
package com.fos.in.modules.payment.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.enums.NotificationType;
import com.fos.in.modules.messaging.service.NotificationService;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.dto.RazorpayPaymentResponse;
import com.fos.in.modules.payment.dto.RefundRequest;
import com.fos.in.modules.payment.dto.RefundResponse;
import com.fos.in.modules.payment.dto.RazorpayWebhookRefundEntity;
import com.fos.in.modules.payment.dto.RazorpayWebhookRequest;
import com.fos.in.modules.payment.entity.Payment;
import com.fos.in.modules.payment.entity.PaymentAttempt;
import com.fos.in.modules.payment.entity.PaymentRefund;
import com.fos.in.modules.payment.enums.RefundStatus;
import com.fos.in.modules.payment.mapper.PaymentAttemptMapper;
import com.fos.in.modules.payment.repository.PaymentAttemptRepository;
import com.fos.in.modules.payment.repository.PaymentRefundRepository;
import com.fos.in.modules.payment.repository.PaymentRepository;
import com.fos.in.modules.payment.repository.RazorpayWebhookEventRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
@Slf4j
public class RazorpayWebhookServiceImpl implements RazorpayWebhookService {

	private final ObjectMapper objectMapper;
	private final PaymentRepository paymentRepository;
	private final RazorpayWebhookSignatureService signatureService;
	private final RazorpayWebhookEventRepository webhookEventRepository;
	private final RazorpayApiService razorpayApiService;
	private final PaymentAttemptRepository paymentAttemptRepository;
	private final PaymentAttemptMapper paymentAttemptMapper;
	private final PaymentRefundRepository paymentRefundRepository;
	private final RazorpayWebhookEventService webhookEventService;
	private final NotificationService notificationService;
	private final UserRepository userRepository;
	private final RefundService refundService;

	@Override
	@Transactional
	public void processWebhook(String payload, String signature, String eventId) {

		// 1. Verify webhook signature
		if (!signatureService.verifyWebhookSignature(payload, signature)) {
			throw new IllegalArgumentException("Invalid Razorpay webhook signature");
		}

		// 2. Validate event ID
		if (eventId == null || eventId.isBlank() || eventId.length() > 100) {
			throw new IllegalArgumentException("Invalid webhook event ID");
		}

		// 3. Quick duplicate check
		if (webhookEventRepository.existsByEventId(eventId)) {
			log.info("Duplicate Razorpay webhook ignored: {}", eventId);
			return;
		}

		try {
			// 4. Parse webhook
			RazorpayWebhookRequest webhook = objectMapper.readValue(payload, RazorpayWebhookRequest.class);

			if (webhook == null || webhook.getEvent() == null || webhook.getEvent().isBlank()) {
				throw new IllegalArgumentException("Invalid webhook event");
			}

			String event = webhook.getEvent();

			// 5. Register event in a separate transaction
			try {
				webhookEventService.registerEvent(eventId, event);
			} catch (DataIntegrityViolationException exception) {
				log.info("Duplicate Razorpay webhook ignored: {}", eventId);
				return;
			}

			// 6. Process webhook
			try {
				if ("payment.captured".equals(event)) {
					processCapturedPayment(webhook);

				} else if ("payment.failed".equals(event)) {
					processFailedPayment(webhook);

				} else if ("refund.processed".equals(event)) {
					processRefundWebhook(webhook, true);

				} else if ("refund.failed".equals(event)) {
					processRefundWebhook(webhook, false);

				} else {
					log.info("Unsupported Razorpay event ignored: {}", event);
				}

			} catch (Exception processingException) {

				// Remove event registration so Razorpay can retry
				try {
					webhookEventService.removeEvent(eventId);
				} catch (Exception cleanupException) {
					log.error("Unable to remove failed webhook event: {}", eventId, cleanupException);
				}

				throw processingException;
			}

			log.info("Razorpay webhook processed successfully: {}", eventId);

		} catch (IllegalArgumentException exception) {
			throw exception;

		} catch (Exception exception) {
			log.error("Razorpay webhook processing failed: {}", eventId, exception);
			throw new IllegalStateException("Unable to process Razorpay webhook", exception);
		}
	}

	private void processCapturedPayment(RazorpayWebhookRequest webhook) {

		if (webhook.getPayload() == null || webhook.getPayload().getPayment() == null
				|| webhook.getPayload().getPayment().getEntity() == null) {

			throw new IllegalArgumentException("Invalid captured payment payload");
		}

		String paymentId = webhook.getPayload().getPayment().getEntity().getId();

		String razorpayOrderId = webhook.getPayload().getPayment().getEntity().getOrderId();

		if (paymentId == null || paymentId.isBlank() || razorpayOrderId == null || razorpayOrderId.isBlank()) {

			throw new IllegalArgumentException("Razorpay payment identifiers are missing");
		}

		// Lock local payment record
		Payment payment = paymentRepository.findByProviderOrderIdForUpdate(razorpayOrderId)
				.orElseThrow(() -> new IllegalArgumentException("Payment record not found"));

		validatePaymentProvider(payment);

		// Idempotency for an already captured payment
		if (payment.getPaymentStatus() == PaymentStatus.PAID) {

			if (paymentId.equals(payment.getProviderPaymentId())) {
				log.info("Payment already captured: {}", paymentId);
				return;
			}

			throw new IllegalStateException("Order already paid using another payment ID");
		}

		if (payment.getPaymentStatus() != PaymentStatus.PENDING) {
			throw new IllegalStateException("Payment is not pending");
		}

		// Fetch authoritative payment details from Razorpay
		RazorpayPaymentResponse razorpayPayment = razorpayApiService.getPayment(paymentId);

		if (razorpayPayment == null) {
			throw new IllegalStateException("Unable to fetch Razorpay payment details");
		}

		// Validate Razorpay order ID
		if (!razorpayOrderId.equals(razorpayPayment.getOrderId())) {
			throw new IllegalArgumentException("Razorpay order ID mismatch");
		}

		// Validate amount
		long expectedAmountInPaise;

		try {
			expectedAmountInPaise = payment.getAmount().multiply(new BigDecimal("100")).longValueExact();

		} catch (ArithmeticException exception) {
			throw new IllegalStateException("Invalid payment amount", exception);
		}

		if (razorpayPayment.getAmount() == null || razorpayPayment.getAmount().longValue() != expectedAmountInPaise) {

			throw new IllegalArgumentException("Razorpay payment amount mismatch");
		}

		// Validate currency
		if (!"INR".equalsIgnoreCase(razorpayPayment.getCurrency()) || !"INR".equalsIgnoreCase(payment.getCurrency())) {

			throw new IllegalArgumentException("Razorpay payment currency mismatch");
		}

		// Validate captured status
		if (!"captured".equalsIgnoreCase(razorpayPayment.getStatus())
				|| !Boolean.TRUE.equals(razorpayPayment.getCaptured())) {

			throw new IllegalStateException("Razorpay payment is not captured");
		}

		// Update local records
		CustomerOrder order = payment.getOrder();
		recordPaymentAttempt(payment, paymentId, PaymentStatus.PAID, null);
		payment.setProviderPaymentId(paymentId);
		payment.setPaymentStatus(PaymentStatus.PAID);
		payment.setPaidAt(LocalDateTime.now());

		order.setPaymentStatus(PaymentStatus.PAID);

		paymentRepository.save(payment);

		notificationService.createNotification(
				order.getCustomer().getId(), "Payment successful", "Your online payment of ₹" + payment.getAmount()
						+ " for order " + order.getOrderNumber() + " was successful.",
				NotificationType.PAYMENT_SUCCESS, "ORDER", order.getId());

		if ((order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REJECTED)) {
			RefundResponse refund = refundInactiveOrder(payment, order);
			log.info("Late payment for cancelled or rejected order {} was refunded with status {}", order.getOrderNumber(),
					refund.getRefundStatus());
		} else {
			notifyKitchenOfPaidOrder(order);
		}
		log.info("Payment successfully captured for order: {}", order.getOrderNumber());
	}

	private RefundResponse refundInactiveOrder(Payment payment, CustomerOrder order) {
		RefundRequest request = new RefundRequest();
		request.setReason("Automatic refund because order " + order.getOrderNumber() + " was cancelled or rejected");
		RefundResponse refund = refundService.createRefund(payment.getId(), request,
				"auto-refund-inactive-order-" + order.getId() + "-payment-" + payment.getId());
		notificationService.createNotification(order.getCustomer().getId(), "Refund requested",
				"Your payment for cancelled or rejected order " + order.getOrderNumber() + " was captured. A refund of ₹"
						+ refund.getAmount() + " has been submitted with status " + refund.getRefundStatus() + ".",
				NotificationType.ORDER_CANCELLED, "ORDER", order.getId());
		return refund;
	}

	private void notifyKitchenOfPaidOrder(CustomerOrder order) {

		List<User> kitchenUsers = userRepository.findAllByRoleInAndStatus(
				List.of(UserRole.KITCHEN_OWNER, UserRole.KITCHEN_MANAGER, UserRole.KITCHEN_STAFF), UserStatus.ACTIVE);

		for (User kitchenUser : kitchenUsers) {
			notificationService.createNotification(kitchenUser.getId(), "New online order received",
					"Online payment for order " + order.getOrderNumber() + " was successful. Please review the order.",
					NotificationType.ORDER_PLACED, "ORDER", order.getId());
		}
	}

	private void processFailedPayment(RazorpayWebhookRequest webhook) {

		if (webhook.getPayload() == null || webhook.getPayload().getPayment() == null
				|| webhook.getPayload().getPayment().getEntity() == null) {

			throw new IllegalArgumentException("Invalid failed payment payload");
		}

		String paymentId = webhook.getPayload().getPayment().getEntity().getId();

		String razorpayOrderId = webhook.getPayload().getPayment().getEntity().getOrderId();

		String failureReason = webhook.getPayload().getPayment().getEntity().getErrorDescription();

		// Validate Razorpay payment ID
		if (paymentId == null || paymentId.isBlank()) {
			throw new IllegalArgumentException("Razorpay payment ID is missing");
		}

		// Validate Razorpay order ID
		if (razorpayOrderId == null || razorpayOrderId.isBlank()) {
			throw new IllegalArgumentException("Razorpay order ID is missing");
		}

		// Find and lock local payment record
		Payment payment = paymentRepository.findByProviderOrderIdForUpdate(razorpayOrderId)
				.orElseThrow(() -> new IllegalArgumentException("Payment record not found"));

		validatePaymentProvider(payment);

		// Record failed attempt only while payment is pending
		if (payment.getPaymentStatus() == PaymentStatus.PENDING) {

			recordPaymentAttempt(payment, paymentId, PaymentStatus.FAILED, failureReason);

			payment.setFailureReason(failureReason);

			paymentRepository.save(payment);

			CustomerOrder order = payment.getOrder();

			notificationService.createNotification(order.getCustomer().getId(), "Payment failed",
					"Your payment attempt for order " + order.getOrderNumber() + " failed. Reason: "
							+ (failureReason != null && !failureReason.isBlank() ? failureReason
									: "Payment could not be completed."),
					NotificationType.PAYMENT_FAILED, "ORDER", order.getId());

			log.warn("Payment attempt failed for order: {}", order.getOrderNumber());
		}
	}

	private void validatePaymentProvider(Payment payment) {

		if (payment.getPaymentMethod() != PaymentMethod.ONLINE || !"RAZORPAY".equals(payment.getPaymentProvider())) {

			throw new IllegalArgumentException("Invalid payment provider");
		}
	}

	private void recordPaymentAttempt(Payment payment, String providerPaymentId, PaymentStatus status,
			String failureReason) {

		if (paymentAttemptRepository.existsByProviderPaymentId(providerPaymentId)) {
			log.info("Payment attempt already recorded: {}", providerPaymentId);
			return;
		}

		PaymentAttempt attempt = paymentAttemptMapper.createAttempt(payment, providerPaymentId);

		attempt.setPaymentStatus(status);
		attempt.setFailureReason(failureReason);
		attempt.setCompletedAt(LocalDateTime.now());

		paymentAttemptRepository.save(attempt);
	}

	private void processRefundWebhook(RazorpayWebhookRequest webhook, boolean processed) {

		if (webhook.getPayload() == null || webhook.getPayload().getRefund() == null
				|| webhook.getPayload().getRefund().getEntity() == null) {
			throw new IllegalArgumentException("Invalid refund webhook payload");
		}

		RazorpayWebhookRefundEntity entity = webhook.getPayload().getRefund().getEntity();
		String expectedStatus = processed ? "processed" : "failed";

		if (entity.getStatus() == null || !expectedStatus.equalsIgnoreCase(entity.getStatus())) {
			throw new IllegalArgumentException("Refund status does not match webhook event");
		}

		String refundId = entity.getId();
		String paymentId = entity.getPaymentId();

		if (refundId == null || refundId.isBlank() || paymentId == null || paymentId.isBlank()) {
			throw new IllegalArgumentException("Refund or payment ID is missing");
		}

		PaymentRefund existingRefund = paymentRefundRepository.findByProviderRefundId(refundId)
				.orElseThrow(() -> new IllegalArgumentException("Refund record not found"));

		Payment payment = paymentRepository.findByIdForUpdate(existingRefund.getPayment().getId())
				.orElseThrow(() -> new IllegalArgumentException("Payment record not found"));

		PaymentRefund refund = paymentRefundRepository.findByProviderRefundIdForUpdate(refundId)
				.orElseThrow(() -> new IllegalArgumentException("Refund record not found"));

		validatePaymentProvider(payment);

		if (payment.getPaymentStatus() != PaymentStatus.PAID && payment.getPaymentStatus() != PaymentStatus.REFUNDED) {
			throw new IllegalStateException("Payment is not eligible for refund processing");
		}
		// Validate original payment
		if (!paymentId.equals(payment.getProviderPaymentId())) {
			throw new IllegalArgumentException("Refund payment ID mismatch");
		}

		// Validate refund amount
		if (entity.getAmount() == null || BigDecimal.valueOf(entity.getAmount())
				.compareTo(refund.getAmount().multiply(BigDecimal.valueOf(100))) != 0) {
			throw new IllegalArgumentException("Refund amount mismatch");
		}

		// Validate currency
		if (entity.getCurrency() != null && !entity.getCurrency().equalsIgnoreCase(refund.getCurrency())) {
			throw new IllegalArgumentException("Refund currency mismatch");
		}

		// Ignore duplicate or already completed status updates
		if (refund.getRefundStatus() == RefundStatus.PROCESSED || refund.getRefundStatus() == RefundStatus.FAILED) {
			log.info("Refund already completed: {}", refundId);
			return;
		}

		if (processed) {
			refund.setRefundStatus(RefundStatus.PROCESSED);
			refund.setProcessedAt(LocalDateTime.now());
		} else {
			refund.setRefundStatus(RefundStatus.FAILED);

			String failureReason = entity.getErrorDescription();

			refund.setFailureReason(
					failureReason != null && !failureReason.isBlank() ? failureReason : "Refund failed at Razorpay");
		}

		paymentRefundRepository.saveAndFlush(refund);

		if (processed) {

			updatePaymentStatusAfterRefund(payment);

			CustomerOrder order = payment.getOrder();

			notificationService.createNotification(order.getCustomer().getId(), "Refund processed",
					"Your refund of ₹" + refund.getAmount() + " for order " + order.getOrderNumber()
							+ " has been processed successfully.",
					NotificationType.REFUND_PROCESSED, "ORDER", order.getId());

		} else {

			CustomerOrder order = payment.getOrder();

			notificationService.createNotification(order.getCustomer().getId(), "Refund failed",
					"Your refund of ₹" + refund.getAmount() + " for order " + order.getOrderNumber()
							+ " could not be processed. Reason: " + refund.getFailureReason(),
					NotificationType.REFUND_FAILED, "ORDER", order.getId());
		}

		log.info("Refund webhook processed. Refund ID: {}, Status: {}", refundId, refund.getRefundStatus());
	}

	private void updatePaymentStatusAfterRefund(Payment payment) {

		BigDecimal processedRefundAmount = paymentRefundRepository
				.sumRefundAmountByPaymentIdAndStatuses(payment.getId(), List.of(RefundStatus.PROCESSED));

		if (processedRefundAmount.compareTo(payment.getAmount()) >= 0) {

			payment.setPaymentStatus(PaymentStatus.REFUNDED);
			payment.getOrder().setPaymentStatus(PaymentStatus.REFUNDED);

			paymentRepository.save(payment);

			log.info("Payment fully refunded. Payment ID: {}", payment.getId());
		}
	}
}
