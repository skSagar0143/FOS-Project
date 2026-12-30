package com.fos.in.modules.kitchen.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.fileupload.service.FileStorageUrlValidator;
import com.fos.in.modules.kitchen.dto.KitchenRequest;
import com.fos.in.modules.kitchen.dto.KitchenResponse;
import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;
import com.fos.in.modules.kitchen.mapper.KitchenMapper;
import com.fos.in.modules.kitchen.repository.KitchenMemberRepository;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class KitchenServiceImpl implements KitchenService {

	private final KitchenRepository kitchenRepository;
	private final KitchenMapper kitchenMapper;
	private final UserRepository userRepository;
	private final FileStorageUrlValidator fileStorageUrlValidator;
	private final KitchenMemberRepository kitchenMemberRepository;

	@Override
	@Transactional
	public KitchenResponse createKitchen(KitchenRequest request) {
		validateLogoUrl(request.getLogoUrl());
		if (kitchenRepository.existsByEmail(request.getEmail())) {
			throw new IllegalArgumentException("Kitchen email already exists");
		}
		if (kitchenRepository.existsByPhone(request.getPhone())) {
			throw new IllegalArgumentException("Kitchen phone already exists");
		}
		User owner = userRepository.findById(request.getOwnerUserId())
				.orElseThrow(() -> new IllegalArgumentException("Selected kitchen owner not found"));
		if (owner.getRole() != UserRole.KITCHEN_OWNER) {
			throw new IllegalArgumentException("Selected user is not a kitchen owner");
		}
		if (owner.getStatus() != UserStatus.ACTIVE) {
			throw new IllegalArgumentException("Selected kitchen owner is not active");
		}
		Kitchen kitchen = kitchenMapper.toEntity(request);
		kitchen.setOwner(owner);
		kitchen.setAdminEnabled(true);
		Kitchen savedKitchen = kitchenRepository.save(kitchen);
		log.info("Kitchen created successfully. Kitchen ID: {}, Owner ID: {}", savedKitchen.getId(), owner.getId());
		return kitchenMapper.toResponse(savedKitchen);
	}

	@Override
	@Transactional(readOnly = true)
	public KitchenResponse getKitchenById(Long id) {
		return kitchenMapper.toResponse(findKitchen(id));
	}

	@Override
	@Transactional(readOnly = true)
	public List<KitchenResponse> getAllKitchens() {
		return kitchenRepository.findAll().stream().map(kitchenMapper::toResponse).toList();
	}

	@Override
	@Transactional
	public KitchenResponse updateKitchen(Long id, KitchenRequest request, Long userId) {
		validateLogoUrl(request.getLogoUrl());
		Kitchen existingKitchen = findOwnedKitchen(id, userId);
		if (!existingKitchen.getEmail().equalsIgnoreCase(request.getEmail())
				&& kitchenRepository.existsByEmail(request.getEmail())) {
			throw new IllegalArgumentException("Kitchen email already exists");
		}
		if (!existingKitchen.getPhone().equals(request.getPhone())
				&& kitchenRepository.existsByPhone(request.getPhone())) {
			throw new IllegalArgumentException("Kitchen phone already exists");
		}
		kitchenMapper.updateEntity(existingKitchen, request);
		Kitchen updatedKitchen = kitchenRepository.save(existingKitchen);
		log.info("Kitchen updated successfully. ID: {}, Owner ID: {}", id, userId);
		return kitchenMapper.toResponse(updatedKitchen);
	}

	@Override
	@Transactional
	public void deleteKitchen(Long id) {
		Kitchen kitchen = findKitchen(id);
		kitchenRepository.delete(kitchen);
		log.info("Kitchen deleted successfully. ID: {}", id);
	}

	@Override
	@Transactional(readOnly = true)
	public KitchenResponse getPublicKitchenById(Long id) {
		Kitchen kitchen = kitchenRepository.findByIdAndAdminEnabledTrue(id)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen not found or currently unavailable"));
		return kitchenMapper.toPublicResponse(kitchen);
	}

	@Override
	@Transactional(readOnly = true)
	public List<KitchenResponse> getPublicKitchens() {
		return kitchenRepository.findAllByAdminEnabledTrue().stream().map(kitchenMapper::toPublicResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<KitchenResponse> getMyKitchens(Long userId) {
		return kitchenRepository.findAllByOwnerId(userId).stream().map(kitchenMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<KitchenResponse> getAccessibleKitchens(Long userId) {
		Map<Long, Kitchen> accessible = new LinkedHashMap<>();
		kitchenRepository.findAllByOwnerId(userId).forEach(kitchen -> accessible.put(kitchen.getId(), kitchen));
		for (KitchenMemberRole role : List.of(KitchenMemberRole.KITCHEN_MANAGER, KitchenMemberRole.KITCHEN_STAFF)) {
			kitchenMemberRepository.findAllByUserIdAndMembershipStatusAndMemberRole(userId, KitchenMemberStatus.ACTIVE, role)
					.forEach(member -> accessible.put(member.getKitchen().getId(), member.getKitchen()));
		}
		return accessible.values().stream().map(kitchenMapper::toResponse).toList();
	}

	private Kitchen findKitchen(Long id) {
		return kitchenRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen not found with ID: " + id));
	}

	private Kitchen findOwnedKitchen(Long kitchenId, Long userId) {
		return kitchenRepository.findByIdAndOwnerId(kitchenId, userId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen not found or you do not own this kitchen"));
	}

	private void validateLogoUrl(String logoUrl) {
		if (logoUrl != null && !logoUrl.isBlank() && !fileStorageUrlValidator.isValidKitchenImageUrl(logoUrl)) {
			throw new IllegalArgumentException("Invalid kitchen image URL");
		}
	}
}
