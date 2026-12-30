package com.fos.in.modules.admin.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.modules.admin.dto.AdminDeliveryPersonDetailResponse;
import com.fos.in.modules.admin.dto.AdminDeliveryPersonDetailResponse.DeliveryActivityInfo;
import com.fos.in.modules.admin.dto.AdminDeliveryPersonResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.delivery.entity.DeliveryAssignment;
import com.fos.in.modules.delivery.repository.DeliveryAssignmentRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;
import com.fos.in.modules.user.service.RefreshTokenService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AdminDeliveryPersonServiceImpl implements AdminDeliveryPersonService {

	private static final int MAX_PAGE_SIZE = 100;

	private final UserRepository userRepository;
	private final DeliveryAssignmentRepository deliveryAssignmentRepository;
	private final RefreshTokenService refreshTokenService;
	private final AdminAuditLogService adminAuditLogService;

	@Override
	public Page<AdminDeliveryPersonResponse> searchDeliveryPersons(String search, UserStatus status, int page,
			int size) {

		validatePagination(page, size);

		if (search != null) {
			search = search.trim();

			if (search.isBlank()) {
				search = null;
			} else if (search.length() > 150) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search text cannot exceed 150 characters");
			}
		}

		Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));

		return userRepository.searchUsersByRole(UserRole.DELIVERY_PERSON, search, status, pageable)
				.map(this::toResponse);
	}

	@Override
	public AdminDeliveryPersonDetailResponse getDeliveryPersonDetails(Long deliveryPersonId) {

		User deliveryPerson = getDeliveryPerson(deliveryPersonId);

		long totalAssignments = deliveryAssignmentRepository.countByDeliveryPersonId(deliveryPersonId);

		long completedDeliveries = deliveryAssignmentRepository
				.countByDeliveryPersonIdAndDeliveredAtIsNotNull(deliveryPersonId);

		long pendingAssignments = deliveryAssignmentRepository
				.countByDeliveryPersonIdAndDeliveredAtIsNull(deliveryPersonId);

		Pageable recentPage = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "assignedAt"));

		Page<DeliveryActivityInfo> activities = deliveryAssignmentRepository
				.findAllByDeliveryPersonIdOrderByAssignedAtDesc(deliveryPersonId, recentPage).map(this::toActivityInfo);

		return AdminDeliveryPersonDetailResponse.builder().id(deliveryPerson.getId())
				.fullName(deliveryPerson.getFullName()).email(deliveryPerson.getEmail())
				.phone(deliveryPerson.getPhone()).status(deliveryPerson.getStatus())
				.emailVerified(deliveryPerson.getEmailVerified()).phoneVerified(deliveryPerson.getPhoneVerified())
				.lastLoginAt(deliveryPerson.getLastLoginAt()).createdAt(deliveryPerson.getCreatedAt())
				.totalAssignments(totalAssignments).completedDeliveries(completedDeliveries)
				.pendingAssignments(pendingAssignments).recentActivities(activities.getContent()).build();
	}

	@Override
	@Transactional
	public AdminDeliveryPersonResponse updateDeliveryPersonStatus(Long deliveryPersonId,
			AdminUserStatusRequest request) {

		if (request == null || request.getStatus() == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Delivery person status is required");
		}

		UserStatus newStatus = request.getStatus();

		if (newStatus != UserStatus.ACTIVE && newStatus != UserStatus.DISABLED) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status can only be ACTIVE or DISABLED");
		}

		User deliveryPerson = getDeliveryPerson(deliveryPersonId);

		deliveryPerson.setStatus(newStatus);

		if (newStatus == UserStatus.ACTIVE) {
			deliveryPerson.setFailedLoginAttempts(0);
			deliveryPerson.setLockedUntil(null);
		} else {
			refreshTokenService.revokeAllUserTokens(deliveryPerson);
		}

		User savedUser = userRepository.save(deliveryPerson);
		adminAuditLogService.log(AdminAuditAction.DELIVERY_PERSON_STATUS_UPDATED, AdminAuditTargetType.DELIVERY_PERSON,
				deliveryPerson.getId(), "Delivery person status changed to " + deliveryPerson.getStatus());
		log.info("Delivery person status updated: deliveryPersonId={}, status={}", deliveryPersonId, newStatus);

		return toResponse(savedUser);
	}

	private User getDeliveryPerson(Long deliveryPersonId) {

		return userRepository.findById(deliveryPersonId).filter(user -> user.getRole() == UserRole.DELIVERY_PERSON)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Delivery person not found"));
	}

	private AdminDeliveryPersonResponse toResponse(User user) {

		return AdminDeliveryPersonResponse.builder().id(user.getId()).fullName(user.getFullName())
				.email(user.getEmail()).phone(user.getPhone()).status(user.getStatus())
				.emailVerified(user.getEmailVerified()).phoneVerified(user.getPhoneVerified())
				.lastLoginAt(user.getLastLoginAt()).createdAt(user.getCreatedAt()).build();
	}

	private DeliveryActivityInfo toActivityInfo(DeliveryAssignment assignment) {

		return DeliveryActivityInfo.builder().assignmentId(assignment.getId()).orderId(assignment.getOrder().getId())
				.orderNumber(assignment.getOrder().getOrderNumber())
				.orderStatus(assignment.getOrder().getStatus().name()).assignedAt(assignment.getAssignedAt())
				.pickedUpAt(assignment.getPickedUpAt()).deliveredAt(assignment.getDeliveredAt()).build();
	}

	private void validatePagination(int page, int size) {

		if (page < 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page cannot be negative");
		}

		if (size < 1 || size > MAX_PAGE_SIZE) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page size must be between 1 and 100");
		}
	}
}