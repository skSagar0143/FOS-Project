
package com.fos.in.modules.payment.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.dto.RazorpayRefundResponse;
import com.fos.in.modules.payment.dto.RefundReconciliationResponse;
import com.fos.in.modules.payment.entity.Payment;
import com.fos.in.modules.payment.entity.PaymentRefund;
import com.fos.in.modules.payment.enums.RefundStatus;
import com.fos.in.modules.payment.repository.PaymentRefundRepository;
import com.fos.in.modules.payment.repository.PaymentRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class RefundReconciliationServiceImpl implements RefundReconciliationService {

	private final PaymentRepository paymentRepository;
	private final PaymentRefundRepository paymentRefundRepository;
	private final RazorpayApiService razorpayApiService;

	@Override
	@Transactional
	public RefundReconciliationResponse reconcileRefunds(Long paymentId) {

		// 1. Lock payment
		Payment payment = paymentRepository.findByIdForUpdate(paymentId)
				.orElseThrow(() -> new IllegalArgumentException("Payment not found"));

		if (!"RAZORPAY".equals(payment.getPaymentProvider()) || payment.getProviderPaymentId() == null
				|| payment.getProviderPaymentId().isBlank()) {
			throw new IllegalStateException("Valid Razorpay payment information is required");
		}

		// 2. Fetch provider refunds
		List<RazorpayRefundResponse> providerRefunds = razorpayApiService.getRefunds(payment.getProviderPaymentId());

		if (providerRefunds == null) {
			throw new IllegalStateException("Razorpay returned an invalid refund list");
		}

		// 3. Validate provider refund records and total amount
		BigDecimal providerRefundTotal = BigDecimal.ZERO;

		for (RazorpayRefundResponse providerRefund : providerRefunds) {

			if (providerRefund == null || providerRefund.getId() == null || providerRefund.getId().isBlank()) {
				throw new IllegalStateException("Invalid refund record received from Razorpay");
			}

			if (!payment.getProviderPaymentId().equals(providerRefund.getPaymentId())) {
				throw new IllegalStateException("Refund payment ID does not match the original payment");
			}

			if (providerRefund.getAmount() == null || providerRefund.getAmount() <= 0) {
				throw new IllegalStateException("Invalid refund amount received from Razorpay");
			}

			if (providerRefund.getCurrency() == null
					|| !payment.getCurrency().equalsIgnoreCase(providerRefund.getCurrency())) {
				throw new IllegalStateException("Refund currency does not match the original payment");
			}

			RefundStatus providerStatus = mapRefundStatus(providerRefund.getStatus());

			if (providerStatus == null) {
				throw new IllegalStateException("Unknown refund status received from Razorpay");
			}

			if (providerStatus == RefundStatus.PROCESSED || providerStatus == RefundStatus.PENDING) {

				BigDecimal refundAmount = BigDecimal.valueOf(providerRefund.getAmount()).movePointLeft(2);

				providerRefundTotal = providerRefundTotal.add(refundAmount);
			}
		}

		if (providerRefundTotal.compareTo(payment.getAmount()) > 0) {
			throw new IllegalStateException("Total Razorpay refunds exceed the original payment amount");
		}

		// 4. Initialize reconciliation response
		RefundReconciliationResponse result = new RefundReconciliationResponse();

		result.setPaymentId(paymentId);
		result.setTotalProviderRefunds(providerRefunds.size());

		// 5. Reconcile individual refunds
		for (RazorpayRefundResponse providerRefund : providerRefunds) {

			BigDecimal refundAmount = BigDecimal.valueOf(providerRefund.getAmount()).movePointLeft(2);

			RefundStatus providerStatus = mapRefundStatus(providerRefund.getStatus());

			PaymentRefund localRefund = paymentRefundRepository.findByProviderRefundIdForUpdate(providerRefund.getId())
					.orElse(null);

			// 6. Recover missing local refund
			if (localRefund == null) {

				PaymentRefund recoveredRefund = new PaymentRefund();

				recoveredRefund.setPayment(payment);
				recoveredRefund.setProviderRefundId(providerRefund.getId());
				recoveredRefund.setAmount(refundAmount);
				recoveredRefund.setCurrency(providerRefund.getCurrency());
				recoveredRefund.setRefundStatus(providerStatus);

				if (providerStatus == RefundStatus.PROCESSED) {
					recoveredRefund.setProcessedAt(LocalDateTime.now());
				}

				paymentRefundRepository.save(recoveredRefund);

				result.setRecoveredRefunds(result.getRecoveredRefunds() + 1);

				continue;
			}

			// 7. Validate existing local refund
			if (localRefund.getPayment() == null || !localRefund.getPayment().getId().equals(paymentId)
					|| localRefund.getAmount() == null || localRefund.getAmount().compareTo(refundAmount) != 0
					|| !payment.getCurrency().equalsIgnoreCase(localRefund.getCurrency())) {

				log.error("Refund data mismatch for provider refund {}", providerRefund.getId());

				result.setFailedRefunds(result.getFailedRefunds() + 1);

				continue;
			}

			RefundStatus localStatus = localRefund.getRefundStatus();

			// 8. Same status: no update required
			if (localStatus == providerStatus) {

				result.setUnchangedRefunds(result.getUnchangedRefunds() + 1);

				continue;
			}

			// 9. Never silently overwrite conflicting final statuses
			if (localStatus == RefundStatus.PROCESSED || localStatus == RefundStatus.FAILED) {

				log.error("Refund status conflict. Refund ID: {}, Local: {}, Razorpay: {}", providerRefund.getId(),
						localStatus, providerStatus);

				result.setFailedRefunds(result.getFailedRefunds() + 1);

				continue;
			}

			// 10. Update pending local refund
			if (localStatus == RefundStatus.PENDING) {

				localRefund.setRefundStatus(providerStatus);

				if (providerStatus == RefundStatus.PROCESSED) {
					localRefund.setProcessedAt(LocalDateTime.now());
				}

				paymentRefundRepository.save(localRefund);

				result.setUpdatedRefunds(result.getUpdatedRefunds() + 1);
			}
		}

		// 11. Recalculate payment and order status
		updatePaymentAndOrderStatus(payment);

		log.info(
				"Refund reconciliation completed for payment {}. Recovered: {}, Updated: {}, Unchanged: {}, Failed: {}",
				paymentId, result.getRecoveredRefunds(), result.getUpdatedRefunds(), result.getUnchangedRefunds(),
				result.getFailedRefunds());

		return result;
	}

	private RefundStatus mapRefundStatus(String status) {

		if ("processed".equalsIgnoreCase(status)) {
			return RefundStatus.PROCESSED;
		}

		if ("failed".equalsIgnoreCase(status)) {
			return RefundStatus.FAILED;
		}

		if ("pending".equalsIgnoreCase(status)) {
			return RefundStatus.PENDING;
		}

		return null;
	}

	private void updatePaymentAndOrderStatus(Payment payment) {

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

		log.info("Payment {} status updated to {}", payment.getId(), newStatus);
	}
}
