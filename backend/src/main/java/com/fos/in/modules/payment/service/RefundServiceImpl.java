
package com.fos.in.modules.payment.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.dto.RazorpayRefundRequest;
import com.fos.in.modules.payment.dto.RazorpayRefundResponse;
import com.fos.in.modules.payment.dto.RefundRequest;
import com.fos.in.modules.payment.dto.RefundResponse;
import com.fos.in.modules.payment.entity.Payment;
import com.fos.in.modules.payment.entity.PaymentRefund;
import com.fos.in.modules.payment.enums.RefundStatus;
import com.fos.in.modules.payment.mapper.PaymentRefundMapper;
import com.fos.in.modules.payment.repository.PaymentRefundRepository;
import com.fos.in.modules.payment.repository.PaymentRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class RefundServiceImpl implements RefundService {

	private final PaymentRepository paymentRepository;
	private final PaymentRefundRepository paymentRefundRepository;
	private final PaymentRefundMapper paymentRefundMapper;
	private final RazorpayApiService razorpayApiService;

	@Override
	@Transactional
	public RefundResponse createRefund(Long paymentId, RefundRequest request, String idempotencyKey) {

		// 1. Validate idempotency key
		if (idempotencyKey == null || idempotencyKey.isBlank()) {
			throw new IllegalArgumentException("Idempotency key is required");
		}

		if (idempotencyKey.length() > 100) {
			throw new IllegalArgumentException("Idempotency key cannot exceed 100 characters");
		}

		if (request == null) {
			throw new IllegalArgumentException("Refund request is required");
		}

		// 2. Lock payment to prevent concurrent refund creation
		Payment payment = paymentRepository.findByIdForUpdate(paymentId)
				.orElseThrow(() -> new IllegalArgumentException("Payment record not found"));

		// 3. Handle duplicate idempotency requests
		Optional<PaymentRefund> existingRefund = paymentRefundRepository.findByPaymentIdAndIdempotencyKey(paymentId,
				idempotencyKey);

		if (existingRefund.isPresent()) {
			log.info("Duplicate refund request detected for payment {}", paymentId);
			return paymentRefundMapper.toResponse(existingRefund.get());
		}

		// 4. Validate payment provider
		if (payment.getPaymentMethod() != PaymentMethod.ONLINE || !"RAZORPAY".equals(payment.getPaymentProvider())) {
			throw new IllegalStateException("Only Razorpay payments can be refunded");
		}

		// 5. Validate payment status
		if (payment.getPaymentStatus() != PaymentStatus.PAID
				&& payment.getPaymentStatus() != PaymentStatus.PARTIALLY_REFUNDED) {
			throw new IllegalStateException("Only paid or partially refunded payments can be refunded");
		}

		// 6. Calculate pending + processed refund amount
		BigDecimal alreadyRefunded = paymentRefundRepository.sumRefundAmountByPaymentIdAndStatuses(paymentId,
				List.of(RefundStatus.PENDING, RefundStatus.PROCESSED));

		if (alreadyRefunded == null) {
			alreadyRefunded = BigDecimal.ZERO;
		}

		// 7. Calculate remaining refundable amount
		BigDecimal remainingAmount = payment.getAmount().subtract(alreadyRefunded);

		if (remainingAmount.compareTo(BigDecimal.ZERO) <= 0) {
			throw new IllegalStateException("Payment has already been fully refunded");
		}

		// 8. Determine requested refund amount
		BigDecimal refundAmount = request.getAmount() == null ? remainingAmount : request.getAmount();

		if (refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
			throw new IllegalArgumentException("Refund amount must be greater than zero");
		}

		if (refundAmount.compareTo(remainingAmount) > 0) {
			throw new IllegalArgumentException("Refund amount exceeds remaining refundable amount");
		}

		// 9. Validate Razorpay payment ID
		if (payment.getProviderPaymentId() == null || payment.getProviderPaymentId().isBlank()) {
			throw new IllegalStateException("Razorpay payment ID is missing");
		}

		// 10. Convert rupees into paise
		long amountInPaise;

		try {
			amountInPaise = refundAmount.multiply(new BigDecimal("100")).longValueExact();
		} catch (ArithmeticException exception) {
			throw new IllegalArgumentException("Invalid refund amount", exception);
		}

		// 11. Create Razorpay refund request
		RazorpayRefundRequest razorpayRequest = new RazorpayRefundRequest();
		razorpayRequest.setAmount(amountInPaise);

		RazorpayRefundResponse razorpayResponse = razorpayApiService.createRefund(payment.getProviderPaymentId(),
				razorpayRequest);

		// 12. Validate Razorpay response
		if (razorpayResponse == null || razorpayResponse.getId() == null || razorpayResponse.getId().isBlank()) {
			throw new IllegalStateException("Invalid refund response from Razorpay");
		}

		if (!payment.getProviderPaymentId().equals(razorpayResponse.getPaymentId())) {
			throw new IllegalStateException("Refund payment ID does not match");
		}

		if (razorpayResponse.getAmount() == null || razorpayResponse.getAmount().longValue() != amountInPaise) {
			throw new IllegalStateException("Refund amount does not match the requested amount");
		}

		if (razorpayResponse.getCurrency() == null
				|| !payment.getCurrency().equalsIgnoreCase(razorpayResponse.getCurrency())) {
			throw new IllegalStateException("Refund currency does not match payment currency");
		}

		// 13. Create local refund record
		PaymentRefund refund = new PaymentRefund();

		refund.setPayment(payment);
		refund.setProviderRefundId(razorpayResponse.getId());
		refund.setIdempotencyKey(idempotencyKey);
		refund.setAmount(refundAmount);
		refund.setCurrency(razorpayResponse.getCurrency());
		refund.setReason(request.getReason());
		refund.setRefundStatus(mapRefundStatus(razorpayResponse.getStatus()));

		if (refund.getRefundStatus() == RefundStatus.PROCESSED) {
			refund.setProcessedAt(LocalDateTime.now());
		}

		PaymentRefund savedRefund = paymentRefundRepository.save(refund);

		// 14. Update payment status for immediately processed refunds
		if (savedRefund.getRefundStatus() == RefundStatus.PROCESSED) {
			updatePaymentStatusAfterRefund(payment);
		}

		log.info("Refund created for payment {}: {}", paymentId, savedRefund.getProviderRefundId());

		return paymentRefundMapper.toResponse(savedRefund);
	}

	@Override
	@Transactional(readOnly = true)
	public List<RefundResponse> getRefundHistory(Long paymentId) {

		paymentRepository.findById(paymentId).orElseThrow(() -> new IllegalArgumentException("Payment not found"));

		return paymentRefundRepository.findAllByPaymentIdOrderByCreatedAtDesc(paymentId).stream()
				.map(paymentRefundMapper::toResponse).toList();
	}

	private RefundStatus mapRefundStatus(String status) {

		if ("processed".equalsIgnoreCase(status)) {
			return RefundStatus.PROCESSED;
		}

		if ("failed".equalsIgnoreCase(status)) {
			return RefundStatus.FAILED;
		}

		return RefundStatus.PENDING;
	}

	private void updatePaymentStatusAfterRefund(Payment payment) {

		BigDecimal processedRefundAmount = paymentRefundRepository
				.sumRefundAmountByPaymentIdAndStatuses(payment.getId(), List.of(RefundStatus.PROCESSED));

		PaymentStatus newStatus;

		if (processedRefundAmount.compareTo(payment.getAmount()) >= 0) {
			newStatus = PaymentStatus.REFUNDED;
		} else if (processedRefundAmount.compareTo(BigDecimal.ZERO) > 0) {
			newStatus = PaymentStatus.PARTIALLY_REFUNDED;
		} else {
			newStatus = PaymentStatus.PAID;
		}

		payment.setPaymentStatus(newStatus);
		payment.getOrder().setPaymentStatus(newStatus);

		paymentRepository.save(payment);

		log.info("Refund status updated for payment {}: {}", payment.getId(), newStatus);
	}
}
