package com.fos.in.modules.admin.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.modules.admin.dto.AdminCustomerDetailResponse;
import com.fos.in.modules.admin.dto.AdminCustomerDetailResponse.CustomerOrderInfo;
import com.fos.in.modules.admin.dto.AdminCustomerResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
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
public class AdminCustomerServiceImpl implements AdminCustomerService {
	private final AdminAuditLogService adminAuditLogService;
	private final UserRepository userRepository;
	private final CustomerOrderRepository orderRepository;
	private final RefreshTokenService refreshTokenService;

	private static final int MAX_PAGE_SIZE = 100;

	@Override
	public Page<AdminCustomerResponse> searchCustomers(String search, UserStatus status, int page, int size) {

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

		return userRepository.searchCustomers(search, status, pageable).map(this::toCustomerResponse);
	}

	@Override
	public AdminCustomerDetailResponse getCustomerDetails(Long customerId) {

		User customer = getCustomer(customerId);

		List<CustomerOrder> orders = orderRepository.findAllByCustomerIdOrderByCreatedAtDesc(customerId);

		List<CustomerOrderInfo> recentOrders = orders.stream().limit(10)
				.map(order -> CustomerOrderInfo.builder().id(order.getId()).orderNumber(order.getOrderNumber())
						.status(order.getStatus()).paymentStatus(order.getPaymentStatus())
						.totalAmount(order.getTotalAmount()).createdAt(order.getCreatedAt()).build())
				.toList();

		BigDecimal paidOrderValue = orderRepository.getCustomerPaidOrderValue(customerId,
				List.of(PaymentStatus.PAID, PaymentStatus.PARTIALLY_REFUNDED));

		return AdminCustomerDetailResponse.builder().id(customer.getId()).fullName(customer.getFullName())
				.email(customer.getEmail()).phone(customer.getPhone()).status(customer.getStatus())
				.emailVerified(customer.getEmailVerified()).phoneVerified(customer.getPhoneVerified())
				.lastLoginAt(customer.getLastLoginAt()).createdAt(customer.getCreatedAt()).totalOrders(orders.size())
				.deliveredOrders(orderRepository.countByCustomerIdAndStatus(customerId, OrderStatus.DELIVERED))
				.cancelledOrders(orderRepository.countByCustomerIdAndStatus(customerId, OrderStatus.CANCELLED))
				.paidOrderValue(paidOrderValue != null ? paidOrderValue : BigDecimal.ZERO).recentOrders(recentOrders)
				.build();
	}

	@Override
	@Transactional
	public AdminCustomerResponse updateCustomerStatus(Long customerId, AdminUserStatusRequest request) {

		if (request == null || request.getStatus() == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer status is required");
		}

		UserStatus newStatus = request.getStatus();

		if (newStatus != UserStatus.ACTIVE && newStatus != UserStatus.DISABLED) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer status can only be ACTIVE or DISABLED");
		}

		User customer = getCustomer(customerId);

		customer.setStatus(newStatus);

		if (newStatus == UserStatus.ACTIVE) {
			customer.setFailedLoginAttempts(0);
			customer.setLockedUntil(null);
		} else {
			refreshTokenService.revokeAllUserTokens(customer);
		}

		User savedCustomer = userRepository.save(customer);
		adminAuditLogService.log(AdminAuditAction.CUSTOMER_STATUS_UPDATED, AdminAuditTargetType.CUSTOMER,
				customer.getId(), "Customer status changed to " + customer.getStatus());
		log.info("Customer account status updated: customerId={}, status={}", customerId, newStatus);

		return toCustomerResponse(savedCustomer);
	}

	private User getCustomer(Long customerId) {

		return userRepository.findById(customerId).filter(user -> user.getRole() == UserRole.CUSTOMER)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));
	}

	private AdminCustomerResponse toCustomerResponse(User customer) {

		return AdminCustomerResponse.builder().id(customer.getId()).fullName(customer.getFullName())
				.email(customer.getEmail()).phone(customer.getPhone()).status(customer.getStatus())
				.emailVerified(customer.getEmailVerified()).phoneVerified(customer.getPhoneVerified())
				.lastLoginAt(customer.getLastLoginAt()).createdAt(customer.getCreatedAt()).build();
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