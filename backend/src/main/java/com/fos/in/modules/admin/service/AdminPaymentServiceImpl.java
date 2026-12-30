package com.fos.in.modules.admin.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.dto.AdminPaymentDetailResponse;
import com.fos.in.modules.admin.dto.AdminPaymentDetailResponse.RefundInfo;
import com.fos.in.modules.admin.dto.AdminPaymentResponse;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.entity.Payment;
import com.fos.in.modules.payment.entity.PaymentRefund;
import com.fos.in.modules.payment.repository.PaymentRefundRepository;
import com.fos.in.modules.payment.repository.PaymentRepository;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AdminPaymentServiceImpl implements AdminPaymentService {

	private final PaymentRepository paymentRepository;
	private final PaymentRefundRepository paymentRefundRepository;

	@Override
	public Page<AdminPaymentResponse> searchPayments(String search, PaymentStatus paymentStatus,
			PaymentMethod paymentMethod, LocalDateTime startDate, LocalDateTime endDate, Pageable pageable) {

		validatePageable(pageable);

		if (startDate != null && endDate != null && !startDate.isBefore(endDate)) {
			throw new IllegalArgumentException("Start date must be before end date");
		}

		String normalizedSearch = normalizeSearch(search);

		Page<Payment> payments = paymentRepository.searchAdminPayments(normalizedSearch, paymentStatus, paymentMethod,
				startDate, endDate, pageable);

		return payments.map(this::mapPaymentResponse);
	}

	@Override
	public AdminPaymentDetailResponse getPaymentDetails(Long paymentId) {

		Payment payment = paymentRepository.findById(paymentId)
				.orElseThrow(() -> new EntityNotFoundException("Payment not found with ID: " + paymentId));

		List<RefundInfo> refunds = paymentRefundRepository.findAllByPaymentIdOrderByCreatedAtDesc(paymentId).stream()
				.map(this::mapRefundInfo).toList();

		return AdminPaymentDetailResponse.builder().id(payment.getId())

				.orderId(payment.getOrder().getId()).orderNumber(payment.getOrder().getOrderNumber())
				.orderStatus(payment.getOrder().getStatus().name())

				.customerId(payment.getOrder().getCustomer().getId())
				.customerName(payment.getOrder().getCustomer().getFullName())
				.customerEmail(payment.getOrder().getCustomer().getEmail())
				.customerPhone(payment.getOrder().getCustomer().getPhone())

				.paymentMethod(payment.getPaymentMethod()).paymentStatus(payment.getPaymentStatus())

				.amount(payment.getAmount()).currency(payment.getCurrency())

				.paymentProvider(payment.getPaymentProvider()).providerOrderId(payment.getProviderOrderId())
				.providerPaymentId(payment.getProviderPaymentId())

				.failureReason(payment.getFailureReason())

				.paidAt(payment.getPaidAt()).failedAt(payment.getFailedAt()).createdAt(payment.getCreatedAt())
				.updatedAt(payment.getUpdatedAt())

				.refunds(refunds).build();
	}

	private AdminPaymentResponse mapPaymentResponse(Payment payment) {

		return AdminPaymentResponse.builder().id(payment.getId()).orderId(payment.getOrder().getId())
				.orderNumber(payment.getOrder().getOrderNumber())

				.customerId(payment.getOrder().getCustomer().getId())
				.customerName(payment.getOrder().getCustomer().getFullName())
				.customerEmail(payment.getOrder().getCustomer().getEmail())

				.paymentMethod(payment.getPaymentMethod()).paymentStatus(payment.getPaymentStatus())

				.amount(payment.getAmount()).currency(payment.getCurrency())

				.paymentProvider(payment.getPaymentProvider()).providerOrderId(payment.getProviderOrderId())
				.providerPaymentId(payment.getProviderPaymentId())

				.paidAt(payment.getPaidAt()).failedAt(payment.getFailedAt()).createdAt(payment.getCreatedAt()).build();
	}

	private RefundInfo mapRefundInfo(PaymentRefund refund) {

		return RefundInfo.builder().id(refund.getId()).providerRefundId(refund.getProviderRefundId())
				.amount(refund.getAmount()).currency(refund.getCurrency()).refundStatus(refund.getRefundStatus())
				.reason(refund.getReason()).failureReason(refund.getFailureReason())
				.processedAt(refund.getProcessedAt()).createdAt(refund.getCreatedAt()).build();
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

		if (pageable == null || pageable.getPageSize() > 100) {
			throw new IllegalArgumentException("Page size must be between 1 and 100");
		}

		if (pageable.getPageNumber() < 0) {
			throw new IllegalArgumentException("Page number cannot be negative");
		}

		if (pageable.getSort().isSorted()) {
			pageable.getSort().forEach(order -> {
				if (!List.of("createdAt", "amount", "paymentStatus", "paidAt").contains(order.getProperty())) {
					throw new IllegalArgumentException("Unsupported payment sort field: " + order.getProperty());
				}
			});
		}
	}
}