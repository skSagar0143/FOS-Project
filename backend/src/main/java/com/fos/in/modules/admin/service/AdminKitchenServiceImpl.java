package com.fos.in.modules.admin.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.dto.AdminKitchenResponse;
import com.fos.in.modules.admin.dto.AdminKitchenStatusRequest;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.repository.KitchenRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdminKitchenServiceImpl implements AdminKitchenService {
	private final AdminAuditLogService adminAuditLogService;
	private final KitchenRepository kitchenRepository;

	@Override
	@Transactional(readOnly = true)
	public Page<AdminKitchenResponse> searchKitchens(String search, Boolean adminEnabled, Boolean isOpen,
			Pageable pageable) {

		if (search != null) {
			search = search.trim();

			if (search.length() > 150) {
				throw new IllegalArgumentException("Search text cannot exceed 150 characters");
			}

			if (search.isBlank()) {
				search = null;
			}
		}

		return kitchenRepository.searchAdminKitchens(search, adminEnabled, isOpen, pageable).map(this::mapToResponse);
	}

	@Override
	@Transactional(readOnly = true)
	public AdminKitchenResponse getKitchenDetails(Long kitchenId) {

		Kitchen kitchen = findKitchen(kitchenId);

		return mapToResponse(kitchen);
	}

	@Override
	@Transactional
	public AdminKitchenResponse updateKitchenStatus(Long kitchenId, Long adminId, AdminKitchenStatusRequest request) {

		Kitchen kitchen = findKitchen(kitchenId);

		Boolean newStatus = request.getAdminEnabled();

		if (newStatus == null) {
			throw new IllegalArgumentException("Admin enabled status is required");
		}

		if (newStatus.equals(kitchen.getAdminEnabled())) {
			return mapToResponse(kitchen);
		}

		kitchen.setAdminEnabled(newStatus);

		Kitchen updatedKitchen = kitchenRepository.save(kitchen);
		adminAuditLogService.log(AdminAuditAction.KITCHEN_STATUS_UPDATED, AdminAuditTargetType.KITCHEN, kitchen.getId(),
				"Kitchen admin status changed to " + kitchen.getAdminEnabled());
		log.info("Kitchen platform status changed. Kitchen ID: {}, Admin ID: {}, Enabled: {}", kitchenId, adminId,
				newStatus);

		return mapToResponse(updatedKitchen);
	}

	private Kitchen findKitchen(Long kitchenId) {

		return kitchenRepository.findById(kitchenId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen not found with ID: " + kitchenId));
	}

	private AdminKitchenResponse mapToResponse(Kitchen kitchen) {

		return AdminKitchenResponse.builder().id(kitchen.getId()).kitchenName(kitchen.getKitchenName())
				.ownerName(kitchen.getOwnerName()).email(kitchen.getEmail()).phone(kitchen.getPhone())
				.city(kitchen.getCity()).state(kitchen.getState()).fssaiLicenseNumber(kitchen.getFssaiLicenseNumber())
				.isOpen(kitchen.getIsOpen()).adminEnabled(kitchen.getAdminEnabled()).createdAt(kitchen.getCreatedAt())
				.updatedAt(kitchen.getUpdatedAt()).build();
	}
}