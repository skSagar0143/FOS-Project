package com.fos.in.modules.admin.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.dto.AdminRefundResponse;
import com.fos.in.modules.payment.entity.PaymentRefund;
import com.fos.in.modules.payment.enums.RefundStatus;
import com.fos.in.modules.payment.repository.PaymentRefundRepository;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AdminRefundServiceImpl implements AdminRefundService {

	private final PaymentRefundRepository paymentRefundRepository;

	@Override
	public Page<AdminRefundResponse> searchRefunds(String search, RefundStatus refundStatus, LocalDateTime startDate,
			LocalDateTime endDate, Pageable pageable) {

		validatePageable(pageable);
		validateDateRange(startDate, endDate);

		String normalizedSearch = normalizeSearch(search);

		Page<PaymentRefund> refunds = paymentRefundRepository.searchAdminRefunds(normalizedSearch, refundStatus,
				startDate, endDate, pageable);

		return refunds.map(this::mapRefundResponse);
	}

	@Override
	public AdminRefundResponse getRefundDetails(Long refundId) {

		if (refundId == null || refundId <= 0) {
			throw new IllegalArgumentException("Invalid refund ID");
		}

		PaymentRefund refund = paymentRefundRepository.findById(refundId)
				.orElseThrow(() -> new EntityNotFoundException("Refund not found with ID: " + refundId));

		return mapRefundResponse(refund);
	}

	private AdminRefundResponse mapRefundResponse(PaymentRefund refund) {

		return AdminRefundResponse.builder().id(refund.getId())

				.paymentId(refund.getPayment().getId()).orderId(refund.getPayment().getOrder().getId())
				.orderNumber(refund.getPayment().getOrder().getOrderNumber())

				.customerId(refund.getPayment().getOrder().getCustomer().getId())
				.customerName(refund.getPayment().getOrder().getCustomer().getFullName())
				.customerEmail(refund.getPayment().getOrder().getCustomer().getEmail())

				.providerRefundId(refund.getProviderRefundId()).amount(refund.getAmount())
				.currency(refund.getCurrency())

				.refundStatus(refund.getRefundStatus())

				.reason(refund.getReason()).failureReason(refund.getFailureReason())

				.processedAt(refund.getProcessedAt()).createdAt(refund.getCreatedAt()).updatedAt(refund.getUpdatedAt())
				.build();
	}

	private void validateDateRange(LocalDateTime startDate, LocalDateTime endDate) {

		if (startDate != null && endDate != null && !startDate.isBefore(endDate)) {
			throw new IllegalArgumentException("Start date must be before end date");
		}
	}

	private String normalizeSearch(String search) {

		if (search == null || search.isBlank()) {
			return null;
		}

		String normalized = search.trim();

		if (normalized.length() > 150) {
			throw new IllegalArgumentException("Search text cannot exceed 150 characters");
		}

		return normalized;
	}

	private void validatePageable(Pageable pageable) {

		if (pageable == null || pageable.isUnpaged() || pageable.getPageSize() > 100) {
			throw new IllegalArgumentException("Page size must be between 1 and 100");
		}

		if (pageable.getPageNumber() < 0) {
			throw new IllegalArgumentException("Page number cannot be negative");
		}

		if (pageable.getSort().isSorted()) {
			pageable.getSort().forEach(order -> {
				if (!List.of("createdAt", "amount", "refundStatus", "processedAt").contains(order.getProperty())) {
					throw new IllegalArgumentException("Unsupported refund sort field: " + order.getProperty());
				}
			});
		}
	}
}