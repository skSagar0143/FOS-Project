package com.fos.in.modules.payment.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.enums.NotificationType;
import com.fos.in.modules.messaging.service.NotificationService;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.config.RazorpayProperties;
import com.fos.in.modules.payment.dto.OnlinePaymentResponse;
import com.fos.in.modules.payment.dto.PaymentResponse;
import com.fos.in.modules.payment.dto.PaymentVerificationRequest;
import com.fos.in.modules.payment.dto.PaymentVerificationResponse;
import com.fos.in.modules.payment.dto.RefundRequest;
import com.fos.in.modules.payment.dto.RefundResponse;
import com.fos.in.modules.payment.dto.RazorpayOrderRequest;
import com.fos.in.modules.payment.dto.RazorpayOrderResponse;
import com.fos.in.modules.payment.dto.RazorpayPaymentResponse;
import com.fos.in.modules.payment.entity.Payment;
import com.fos.in.modules.payment.entity.PaymentAttempt;
import com.fos.in.modules.payment.mapper.PaymentAttemptMapper;
import com.fos.in.modules.payment.mapper.PaymentMapper;
import com.fos.in.modules.payment.repository.PaymentAttemptRepository;
import com.fos.in.modules.payment.repository.PaymentRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PaymentServiceImpl implements PaymentService {

	private final PaymentRepository paymentRepository;
	private final PaymentMapper paymentMapper;
	private final RazorpayApiService razorpayApiService;
	private final RazorpayProperties razorpayProperties;
	private final RazorpaySignatureService razorpaySignatureService;
	private final PaymentAttemptRepository paymentAttemptRepository;
	private final PaymentAttemptMapper paymentAttemptMapper;
	private final NotificationService notificationService;
	private final UserRepository userRepository;
	private final RefundService refundService;

	@Override
	public PaymentResponse createCodPayment(CustomerOrder order) {

		if (order.getPaymentMethod() != PaymentMethod.COD) {
			throw new IllegalArgumentException("Order payment method is not COD");
		}

		Payment payment = new Payment();

		payment.setOrder(order);
		payment.setPaymentMethod(PaymentMethod.COD);
		payment.setPaymentStatus(PaymentStatus.PENDING);
		payment.setAmount(order.getTotalAmount());
		payment.setCurrency("INR");
		payment.setPaymentProvider("CASH_ON_DELIVERY");

		Payment savedPayment = paymentRepository.save(payment);

		log.info("COD payment record created for order: {}", order.getOrderNumber());

		return paymentMapper.toResponse(savedPayment);
	}

	@Override
	public PaymentResponse confirmCodPayment(CustomerOrder order) {

		if (order.getPaymentMethod() != PaymentMethod.COD) {
			throw new IllegalStateException("This order is not a COD order");
		}

		if (order.getStatus() != OrderStatus.OUT_FOR_DELIVERY) {
			throw new IllegalStateException("Cash can only be collected while the order is out for delivery");
		}

		if (order.getPaymentStatus() != PaymentStatus.PENDING) {
			throw new IllegalStateException("Payment is not pending");
		}

		List<Payment> payments = paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(order.getId());

		Payment payment = payments.stream().filter(item -> item.getPaymentMethod() == PaymentMethod.COD)
				.filter(item -> item.getPaymentStatus() == PaymentStatus.PENDING).findFirst()
				.orElseThrow(() -> new IllegalStateException("Pending COD payment not found"));

		payment.setPaymentStatus(PaymentStatus.PAID);
		payment.setPaidAt(LocalDateTime.now());

		order.setPaymentStatus(PaymentStatus.PAID);

		Payment savedPayment = paymentRepository.save(payment);
		notificationService.createNotification(order.getCustomer().getId(), "Payment received",
				"Your cash payment of ₹" + savedPayment.getAmount() + " for order " + order.getOrderNumber()
						+ " has been collected successfully.",
				NotificationType.PAYMENT_SUCCESS, "ORDER", order.getId());
		log.info("COD payment collected for order: {}", order.getOrderNumber());

		return paymentMapper.toResponse(savedPayment);
	}

	@Override
	public OnlinePaymentResponse createOnlinePayment(CustomerOrder order) {

		if (order.getPaymentMethod() != PaymentMethod.ONLINE) {
			throw new IllegalStateException("Order is not an online payment order");
		}

		if (order.getStatus() != OrderStatus.PLACED) {
			throw new IllegalStateException("Payment cannot be started for an order that is no longer active");
		}

		if (order.getPaymentStatus() != PaymentStatus.PENDING) {
			throw new IllegalStateException("Order payment is not pending");
		}

		if (order.getTotalAmount() == null || order.getTotalAmount().signum() <= 0) {
			throw new IllegalStateException("Invalid order amount");
		}

		// Reuse the active Razorpay order so repeated clicks or retries cannot create
		// multiple independently payable payment records for the same customer order.
		Payment existingPendingPayment = paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(order.getId()).stream()
				.filter(existing -> existing.getPaymentMethod() == PaymentMethod.ONLINE)
				.filter(existing -> existing.getPaymentStatus() == PaymentStatus.PENDING)
				.filter(existing -> existing.getProviderOrderId() != null && !existing.getProviderOrderId().isBlank())
				.findFirst().orElse(null);

		if (existingPendingPayment != null) {
			return OnlinePaymentResponse.builder().paymentId(existingPendingPayment.getId()).orderId(order.getId())
					.orderNumber(order.getOrderNumber()).razorpayOrderId(existingPendingPayment.getProviderOrderId())
					.razorpayKeyId(razorpayProperties.getKeyId()).amount(existingPendingPayment.getAmount())
					.currency(existingPendingPayment.getCurrency()).build();
		}

		// Convert INR into paise
		long amountInPaise;

		try {
			amountInPaise = order.getTotalAmount().multiply(new BigDecimal("100")).longValueExact();

		} catch (ArithmeticException exception) {
			throw new IllegalStateException("Order amount must have a maximum of two decimal places", exception);
		}

		RazorpayOrderRequest request = RazorpayOrderRequest.builder().amount(amountInPaise).currency("INR")
				.receipt(order.getOrderNumber())
				.notes(Map.of("orderNumber", order.getOrderNumber(), "internalOrderId", order.getId().toString()))
				.build();

		RazorpayOrderResponse razorpayResponse = razorpayApiService.createOrder(request);

		Payment payment = new Payment();

		payment.setOrder(order);
		payment.setPaymentMethod(PaymentMethod.ONLINE);
		payment.setPaymentStatus(PaymentStatus.PENDING);
		payment.setAmount(order.getTotalAmount());
		payment.setCurrency("INR");
		payment.setPaymentProvider("RAZORPAY");
		payment.setProviderOrderId(razorpayResponse.getId());

		Payment savedPayment = paymentRepository.save(payment);

		log.info("Online payment initiated for order: {}", order.getOrderNumber());

		return OnlinePaymentResponse.builder().paymentId(savedPayment.getId()).orderId(order.getId())
				.orderNumber(order.getOrderNumber()).razorpayOrderId(razorpayResponse.getId())
				.razorpayKeyId(razorpayProperties.getKeyId()).amount(order.getTotalAmount()).currency("INR").build();
	}

	@Override
	@Transactional
	public PaymentVerificationResponse verifyOnlinePayment(Long customerId, PaymentVerificationRequest request) {

		Payment payment = paymentRepository.findByProviderOrderIdForUpdate(request.getRazorpayOrderId())
				.orElseThrow(() -> new IllegalArgumentException("Payment record not found"));

		CustomerOrder order = payment.getOrder();

		// Verify customer ownership
		if (!order.getCustomer().getId().equals(customerId)) {
			throw new IllegalArgumentException("Unauthorized payment verification");
		}

		// Verify payment provider
		if (payment.getPaymentMethod() != PaymentMethod.ONLINE || !"RAZORPAY".equals(payment.getPaymentProvider())) {
			throw new IllegalStateException("Invalid payment provider");
		}

		// Verify Razorpay signature
		boolean validSignature = razorpaySignatureService.verifyPaymentSignature(request.getRazorpayOrderId(),
				request.getRazorpayPaymentId(), request.getRazorpaySignature());

		if (!validSignature) {
			throw new IllegalArgumentException("Invalid Razorpay payment signature");
		}

		// Idempotency: webhook may have already confirmed payment
		if (payment.getPaymentStatus() == PaymentStatus.PAID) {

			if (request.getRazorpayPaymentId().equals(payment.getProviderPaymentId())) {

				return PaymentVerificationResponse.builder().paymentId(payment.getId()).orderId(order.getId())
						.orderNumber(order.getOrderNumber()).paymentStatus(payment.getPaymentStatus())
						.razorpayPaymentId(payment.getProviderPaymentId()).paidAt(payment.getPaidAt())
						.message("Payment was already verified successfully").build();
			}

			throw new IllegalStateException("Order has already been paid using another payment ID");
		}

		if (payment.getPaymentStatus() != PaymentStatus.PENDING) {
			throw new IllegalStateException("Payment is not pending");
		}

		// Check whether payment ID has already been processed
		if (paymentRepository.findByProviderPaymentId(request.getRazorpayPaymentId()).isPresent()) {
			throw new IllegalStateException("Payment ID has already been processed");
		}

		// Fetch actual payment details directly from Razorpay
		RazorpayPaymentResponse razorpayPayment = razorpayApiService.getPayment(request.getRazorpayPaymentId());

		if (razorpayPayment == null) {
			throw new IllegalStateException("Unable to retrieve Razorpay payment details");
		}

		// Verify Razorpay order ID
		if (!request.getRazorpayOrderId().equals(razorpayPayment.getOrderId())) {
			throw new IllegalArgumentException("Razorpay payment does not belong to this order");
		}

		// Verify amount
		long expectedAmountInPaise;

		try {
			expectedAmountInPaise = payment.getAmount().multiply(new BigDecimal("100")).longValueExact();

		} catch (ArithmeticException exception) {
			throw new IllegalStateException("Invalid payment amount", exception);
		}

		if (razorpayPayment.getAmount() == null || razorpayPayment.getAmount().longValue() != expectedAmountInPaise) {
			throw new IllegalArgumentException("Payment amount does not match order amount");
		}

		// Verify currency
		if (!"INR".equalsIgnoreCase(razorpayPayment.getCurrency()) || !"INR".equalsIgnoreCase(payment.getCurrency())) {
			throw new IllegalArgumentException("Payment currency mismatch");
		}

		// Only captured payments can be marked as PAID
		if (!"captured".equalsIgnoreCase(razorpayPayment.getStatus())
				|| !Boolean.TRUE.equals(razorpayPayment.getCaptured())) {
			throw new IllegalStateException("Razorpay payment has not been captured");
		}

		// Record successful payment attempt
		recordPaymentAttempt(payment, request.getRazorpayPaymentId(), PaymentStatus.PAID, null);

		// Update main payment
		payment.setProviderPaymentId(request.getRazorpayPaymentId());
		payment.setPaymentStatus(PaymentStatus.PAID);
		payment.setPaidAt(LocalDateTime.now());

		order.setPaymentStatus(PaymentStatus.PAID);

		Payment savedPayment = paymentRepository.save(payment);
		notificationService.createNotification(
				order.getCustomer().getId(), "Payment successful", "Your online payment of ₹" + savedPayment.getAmount()
						+ " for order " + order.getOrderNumber() + " was successful.",
				NotificationType.PAYMENT_SUCCESS, "ORDER", order.getId());

		if ((order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REJECTED)) {
			RefundResponse refund = refundInactiveOrder(savedPayment, order);
			return PaymentVerificationResponse.builder().paymentId(savedPayment.getId()).orderId(order.getId())
					.orderNumber(order.getOrderNumber()).paymentStatus(order.getPaymentStatus())
					.razorpayPaymentId(savedPayment.getProviderPaymentId()).paidAt(savedPayment.getPaidAt())
					.message("Payment was captured after the order became inactive. Refund status: " + refund.getRefundStatus()).build();
		}

		notifyKitchenOfPaidOrder(order);
		log.info("Razorpay payment verified with server for order: {}", order.getOrderNumber());

		return PaymentVerificationResponse.builder().paymentId(savedPayment.getId()).orderId(order.getId())
				.orderNumber(order.getOrderNumber()).paymentStatus(savedPayment.getPaymentStatus())
				.razorpayPaymentId(savedPayment.getProviderPaymentId()).paidAt(savedPayment.getPaidAt())
				.message("Payment verified successfully").build();
	}

	private RefundResponse refundCancelledOrder(Payment payment, CustomerOrder order) {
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

	private void recordPaymentAttempt(Payment payment, String providerPaymentId, PaymentStatus status,
			String failureReason) {

		if (paymentAttemptRepository.existsByProviderPaymentId(providerPaymentId)) {

			log.info("Payment attempt already recorded: {}", providerPaymentId);
			return;
		}

		PaymentAttempt attempt = paymentAttemptMapper.createAttempt(payment, providerPaymentId);

		attempt.setPaymentStatus(status);
		attempt.setFailureReason(failureReason);

		if (status == PaymentStatus.PAID) {
			attempt.setCompletedAt(LocalDateTime.now());
		}

		paymentAttemptRepository.save(attempt);
	}

}
