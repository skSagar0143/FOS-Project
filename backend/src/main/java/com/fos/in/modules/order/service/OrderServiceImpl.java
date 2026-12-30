package com.fos.in.modules.order.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.modules.address.entity.CustomerAddress;
import com.fos.in.modules.address.repository.CustomerAddressRepository;
import com.fos.in.modules.cart.dto.AddToCartRequest;
import com.fos.in.modules.cart.dto.CartResponse;
import com.fos.in.modules.cart.entity.Cart;
import com.fos.in.modules.cart.entity.CartItem;
import com.fos.in.modules.cart.repository.CartItemRepository;
import com.fos.in.modules.cart.repository.CartRepository;
import com.fos.in.modules.cart.service.CartService;
import com.fos.in.modules.coupon.entity.Coupon;
import com.fos.in.modules.coupon.entity.CouponUsage;
import com.fos.in.modules.coupon.enums.CouponDiscountType;
import com.fos.in.modules.coupon.repository.CouponRepository;
import com.fos.in.modules.coupon.repository.CouponUsageRepository;
import com.fos.in.modules.delivery.dto.DeliveryFeeResponse;
import com.fos.in.modules.delivery.entity.DeliveryAssignment;
import com.fos.in.modules.delivery.enums.DeliveryAssignmentStatus;
import com.fos.in.modules.delivery.repository.DeliveryAssignmentRepository;
import com.fos.in.modules.delivery.service.DeliveryFeeService;
import com.fos.in.modules.kitchen.dto.KitchenOperationalStatusResponse;
import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.kitchen.service.KitchenOperationsService;
import com.fos.in.modules.menu.entity.FoodItem;
import com.fos.in.modules.messaging.enums.NotificationType;
import com.fos.in.modules.messaging.service.ConversationService;
import com.fos.in.modules.messaging.service.NotificationService;
import com.fos.in.modules.order.dto.OrderResponse;
import com.fos.in.modules.order.dto.OrderTrackingResponse;
import com.fos.in.modules.order.dto.PlaceOrderRequest;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.entity.OrderItem;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.order.mapper.OrderMapper;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.payment.dto.RefundRequest;
import com.fos.in.modules.payment.dto.RefundResponse;
import com.fos.in.modules.payment.entity.Payment;
import com.fos.in.modules.payment.repository.PaymentRepository;
import com.fos.in.modules.payment.service.PaymentService;
import com.fos.in.modules.payment.service.RefundService;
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
public class OrderServiceImpl implements OrderService {

	private final CustomerOrderRepository orderRepository;
	private final CartRepository cartRepository;
	private final CartItemRepository cartItemRepository;
	private final CustomerAddressRepository addressRepository;
	private final UserRepository userRepository;
	private final OrderMapper orderMapper;
	private final KitchenRepository kitchenRepository;
	private final DeliveryFeeService deliveryFeeService;
	private final PaymentService paymentService;
	private final PaymentRepository paymentRepository;
	private final RefundService refundService;
	private final OrderStatusHistoryService orderStatusHistoryService;
	private final CartService cartService;
	private final ConversationService conversationService;
	private final NotificationService notificationService;
	private final KitchenOperationsService kitchenOperationsService;
	private final CouponRepository couponRepository;
	private final CouponUsageRepository couponUsageRepository;
	private final DeliveryAssignmentRepository deliveryAssignmentRepository;

	@Override
	@Transactional
	public OrderResponse placeOrder(Long customerId, PlaceOrderRequest request) {

		User customer = getCustomer(customerId);

		CustomerAddress address = addressRepository.findByIdAndCustomerId(request.getAddressId(), customerId)
				.orElseThrow(() -> new IllegalArgumentException("Delivery address not found"));

		Kitchen kitchen = kitchenRepository.findFirstByOrderByIdAsc().orElseThrow(
				() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kitchen configuration not found"));

		if (!Boolean.TRUE.equals(kitchen.getAdminEnabled())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "This kitchen is currently unavailable");
		}

		if (!Boolean.TRUE.equals(kitchen.getIsOpen())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Kitchen is currently closed");
		}

		KitchenOperationalStatusResponse operationalStatus = kitchenOperationsService
				.getOperationalStatus(kitchen.getId());

		if (!operationalStatus.isAcceptingOrders()) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, operationalStatus.getStatusMessage());
		}

		Cart cart = cartRepository.findByCustomerId(customerId)
				.orElseThrow(() -> new IllegalArgumentException("Cart not found"));

		List<CartItem> cartItems = cartItemRepository.findAllByCartId(cart.getId());

		if (cartItems.isEmpty()) {
			throw new IllegalArgumentException("Your cart is empty");
		}

		PaymentMethod paymentMethod = request.getPaymentMethod();

		if (paymentMethod == null) {
			throw new IllegalArgumentException("Payment method is required");
		}

		if (paymentMethod != PaymentMethod.COD && paymentMethod != PaymentMethod.ONLINE) {
			throw new IllegalArgumentException("Unsupported payment method");
		}

		CustomerOrder order = new CustomerOrder();

		order.setOrderNumber(generateOrderNumber());
		order.setCustomer(customer);
		order.setKitchen(kitchen);
		order.setStatus(OrderStatus.PLACED);
		order.setPaymentMethod(paymentMethod);
		order.setPaymentStatus(PaymentStatus.PENDING);

		setDeliveryAddress(order, address);
		order.setCustomerNote(request.getCustomerNote());

		// Calculate subtotal and prepare order items.
		BigDecimal subtotal = BigDecimal.ZERO;

		for (CartItem cartItem : cartItems) {

			FoodItem foodItem = cartItem.getFoodItem();

			if (!Boolean.TRUE.equals(foodItem.getActive()) || !Boolean.TRUE.equals(foodItem.getAvailable())) {
				throw new IllegalArgumentException(foodItem.getName() + " is currently unavailable");
			}

			BigDecimal currentPrice = foodItem.getPrice();

			if (currentPrice == null || currentPrice.compareTo(BigDecimal.ZERO) <= 0) {
				throw new IllegalArgumentException("Invalid price for " + foodItem.getName());
			}

			BigDecimal itemTotal = currentPrice.multiply(BigDecimal.valueOf(cartItem.getQuantity()));

			OrderItem orderItem = new OrderItem();

			orderItem.setOrder(order);
			orderItem.setFoodItem(foodItem);
			orderItem.setFoodName(foodItem.getName());
			orderItem.setQuantity(cartItem.getQuantity());
			orderItem.setUnitPrice(currentPrice);
			orderItem.setTotalPrice(itemTotal);

			order.getItems().add(orderItem);

			subtotal = subtotal.add(itemTotal);
		}

		// Calculate delivery fee.
		DeliveryFeeResponse deliveryFeeResponse = deliveryFeeService.calculateDeliveryFee(kitchen, address, subtotal);

		BigDecimal deliveryFee = deliveryFeeResponse.getDeliveryFee();

		order.setDeliveryDistanceKm(deliveryFeeResponse.getDistanceKm());
		order.setFreeDeliveryApplied(deliveryFeeResponse.isFreeDeliveryApplied());

		BigDecimal taxAmount = BigDecimal.ZERO;
		BigDecimal discountAmount = BigDecimal.ZERO;

		Coupon appliedCoupon = null;

		// Apply coupon if supplied.
		String couponCode = request.getCouponCode();

		if (couponCode != null && !couponCode.isBlank()) {

			String normalizedCode = couponCode.trim().toUpperCase(java.util.Locale.ROOT);

			appliedCoupon = couponRepository.findByCodeIgnoreCaseForUpdate(normalizedCode)
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid coupon code"));

			validateCouponForCheckout(appliedCoupon, customerId, subtotal, kitchen.getId());

			discountAmount = calculateCouponDiscount(appliedCoupon, subtotal);

			order.setCouponCode(appliedCoupon.getCode());
		}

		// Calculate final payable amount.
		BigDecimal totalAmount = subtotal.add(deliveryFee).add(taxAmount).subtract(discountAmount);

		if (totalAmount.compareTo(BigDecimal.ZERO) <= 0) {
			throw new IllegalArgumentException("Invalid order total");
		}

		order.setSubtotal(subtotal);
		order.setDeliveryFee(deliveryFee);
		order.setTaxAmount(taxAmount);
		order.setDiscountAmount(discountAmount);
		order.setTotalAmount(totalAmount);

		// Save order.
		CustomerOrder savedOrder = orderRepository.save(order);

		// Record coupon usage.
		if (appliedCoupon != null) {

			CouponUsage couponUsage = CouponUsage.builder().coupon(appliedCoupon).customer(customer).order(savedOrder)
					.discountAmount(discountAmount).build();

			couponUsageRepository.save(couponUsage);

			int currentUsageCount = appliedCoupon.getUsageCount() != null ? appliedCoupon.getUsageCount() : 0;

			appliedCoupon.setUsageCount(currentUsageCount + 1);

			couponRepository.save(appliedCoupon);

			log.info("Coupon {} applied to order {} for customer {}", appliedCoupon.getCode(),
					savedOrder.getOrderNumber(), customerId);
		}

		// Create order conversation.
		conversationService.createConversation(savedOrder.getId());

		// Record order status history.
		orderStatusHistoryService.recordStatusChange(savedOrder, OrderStatus.PLACED,
				"Order placed successfully by customer");

		// Create payment record only for COD.
		if (paymentMethod == PaymentMethod.COD) {
			paymentService.createCodPayment(savedOrder);
		}

		// Notify customer according to payment method.
		if (paymentMethod == PaymentMethod.COD) {

			notificationService.createNotification(customerId, "Order placed successfully",
					"Your order " + savedOrder.getOrderNumber()
							+ " has been placed successfully. Payment method: Cash on Delivery.",
					NotificationType.ORDER_PLACED, "ORDER", savedOrder.getId());

		} else {

			notificationService.createNotification(customerId, "Order created - Payment pending",
					"Your order " + savedOrder.getOrderNumber()
							+ " has been created. Complete your online payment to confirm it.",
					NotificationType.ORDER_PLACED, "ORDER", savedOrder.getId());
		}

		// Notify kitchen immediately only for COD.
		// Online orders are notified after successful Razorpay verification.
		if (paymentMethod == PaymentMethod.COD) {

			List<User> kitchenUsers = userRepository.findAllByRoleInAndStatus(
					List.of(UserRole.KITCHEN_OWNER, UserRole.KITCHEN_MANAGER, UserRole.KITCHEN_STAFF),
					UserStatus.ACTIVE);

			for (User kitchenUser : kitchenUsers) {

				notificationService.createNotification(kitchenUser.getId(), "New order received",
						"A new COD order " + savedOrder.getOrderNumber() + " has been placed.",
						NotificationType.ORDER_PLACED, "ORDER", savedOrder.getId());
			}
		}

		// Clear customer cart after successful order creation.
		cartItemRepository.deleteAllByCartId(cart.getId());

		log.info("Order {} placed successfully for customer {} using {}", savedOrder.getOrderNumber(), customerId,
				paymentMethod);

		return toOrderResponse(savedOrder);
	}

	@Override
	@Transactional(readOnly = true)
	public OrderResponse getOrder(Long customerId, Long orderId) {

		CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Order not found"));

		return toOrderResponse(order);
	}

	@Override
	@Transactional(readOnly = true)
	public OrderResponse getOrderByNumber(Long customerId, String orderNumber) {

		CustomerOrder order = orderRepository.findByOrderNumber(orderNumber)
				.filter(o -> o.getCustomer().getId().equals(customerId))
				.orElseThrow(() -> new IllegalArgumentException("Order not found"));

		return toOrderResponse(order);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<OrderResponse> getCustomerOrders(Long customerId, int page, int size) {

		getCustomer(customerId);

		if (page < 0) {
			throw new IllegalArgumentException("Page cannot be negative");
		}

		if (size < 1 || size > 100) {
			throw new IllegalArgumentException("Page size must be between 1 and 100");
		}

		Pageable pageable = PageRequest.of(page, size);

		return orderRepository.findAllByCustomerIdOrderByCreatedAtDesc(customerId, pageable)
				.map(orderMapper::toResponse);
	}

	@Override
	@Transactional
	public OrderResponse cancelOrder(Long customerId, Long orderId) {

		CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Order not found"));

		if (order.getStatus() != OrderStatus.PLACED) {
			throw new IllegalStateException("Only newly placed orders can be cancelled");
		}

		RefundResponse cancellationRefund = null;

		// Automatically initiate a Razorpay refund when a paid online order is cancelled.
		if (order.getPaymentMethod() == PaymentMethod.ONLINE
				&& (order.getPaymentStatus() == PaymentStatus.PAID
						|| order.getPaymentStatus() == PaymentStatus.PARTIALLY_REFUNDED)) {

			Payment paidPayment = paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId).stream()
					.filter(payment -> payment.getPaymentMethod() == PaymentMethod.ONLINE)
					.filter(payment -> payment.getPaymentStatus() == PaymentStatus.PAID
							|| payment.getPaymentStatus() == PaymentStatus.PARTIALLY_REFUNDED)
					.findFirst()
					.orElseThrow(() -> new IllegalStateException(
							"Paid online payment record was not found; cancellation cannot safely proceed"));

			RefundRequest refundRequest = new RefundRequest();
			refundRequest.setReason("Customer cancelled order " + order.getOrderNumber());
			cancellationRefund = refundService.createRefund(paidPayment.getId(), refundRequest,
					"customer-cancel-order-" + orderId + "-payment-" + paidPayment.getId());
			log.info("Refund {} initiated for customer-cancelled order {} with status {}",
					cancellationRefund.getId(), order.getOrderNumber(), cancellationRefund.getRefundStatus());
		}

		// Release coupon usage if this order used a coupon.
		CouponUsage couponUsage = couponUsageRepository.findByOrderId(orderId).orElse(null);

		if (couponUsage != null && !Boolean.TRUE.equals(couponUsage.getReleased())) {

			// Lock the coupon before changing its usage state.
			couponRepository.findByCodeIgnoreCaseForUpdate(couponUsage.getCoupon().getCode())
					.orElseThrow(() -> new IllegalStateException("Applied coupon not found"));

			couponUsage.setReleased(true);
			couponUsage.setReleasedAt(LocalDateTime.now());

			couponUsageRepository.save(couponUsage);

			log.info("Coupon {} usage released for cancelled order {}", couponUsage.getCoupon().getCode(),
					order.getOrderNumber());
		}

		order.setStatus(OrderStatus.CANCELLED);
		order.setCancelledAt(LocalDateTime.now());
		order.setCancellationReason("Cancelled by customer");

		orderStatusHistoryService.recordStatusChange(order, OrderStatus.CANCELLED, "Order cancelled by customer");

		CustomerOrder updatedOrder = orderRepository.save(order);

		String cancellationMessage = "Your order " + updatedOrder.getOrderNumber() + " has been cancelled successfully.";
		if (cancellationRefund != null) {
			cancellationMessage += " Your online refund of ₹" + cancellationRefund.getAmount()
					+ " has been submitted with status " + cancellationRefund.getRefundStatus() + ".";
		}
		notificationService.createNotification(customerId, "Order cancelled", cancellationMessage,
				NotificationType.ORDER_CANCELLED, "ORDER", updatedOrder.getId());

		log.info("Order {} cancelled by customer {}", updatedOrder.getOrderNumber(), customerId);

		return toOrderResponse(updatedOrder);
	}

	private User getCustomer(Long customerId) {

		return userRepository.findById(customerId).filter(user -> user.getRole() == UserRole.CUSTOMER)
				.filter(user -> user.getStatus() == UserStatus.ACTIVE)
				.orElseThrow(() -> new IllegalArgumentException("Active customer account not found"));
	}

	private void setDeliveryAddress(CustomerOrder order, CustomerAddress address) {

		order.setDeliveryName(address.getFullName());
		order.setDeliveryPhone(address.getPhone());
		order.setAddressLine1(address.getAddressLine1());
		order.setAddressLine2(address.getAddressLine2());
		order.setLandmark(address.getLandmark());
		order.setCity(address.getCity());
		order.setState(address.getState());
		order.setPincode(address.getPincode());
		order.setDeliveryLatitude(address.getLatitude());
		order.setDeliveryLongitude(address.getLongitude());
	}

	private String generateOrderNumber() {

		return "ORD-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
	}

	private OrderResponse toOrderResponse(CustomerOrder order) {

		OrderResponse response = orderMapper.toResponse(order);

		return OrderResponse.builder().id(response.getId()).orderNumber(response.getOrderNumber())
				.status(response.getStatus()).paymentMethod(response.getPaymentMethod())
				.paymentStatus(response.getPaymentStatus()).items(response.getItems())
				.deliveryName(response.getDeliveryName()).deliveryPhone(response.getDeliveryPhone())
				.addressLine1(response.getAddressLine1()).addressLine2(response.getAddressLine2())
				.landmark(response.getLandmark()).city(response.getCity()).state(response.getState())
				.pincode(response.getPincode()).subtotal(response.getSubtotal()).deliveryFee(response.getDeliveryFee())
				.taxAmount(response.getTaxAmount()).discountAmount(response.getDiscountAmount())
				.totalAmount(response.getTotalAmount()).deliveryDistanceKm(response.getDeliveryDistanceKm())
				.freeDeliveryApplied(response.getFreeDeliveryApplied()).customerNote(response.getCustomerNote())
				.cancellationReason(response.getCancellationReason())
				.statusHistory(orderStatusHistoryService.getOrderTimeline(order.getId()))
				.acceptedAt(response.getAcceptedAt()).deliveredAt(response.getDeliveredAt())
				.cancelledAt(response.getCancelledAt()).createdAt(response.getCreatedAt())
				.updatedAt(response.getUpdatedAt()).build();
	}

	@Override
	@Transactional
	public CartResponse reorder(Long customerId, Long orderId) {

		getCustomer(customerId);

		CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

		if (order.getItems() == null || order.getItems().isEmpty()) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "This order has no items to reorder");
		}

		List<AddToCartRequest> requests = order.getItems().stream().map(item -> {
			AddToCartRequest request = new AddToCartRequest();
			request.setFoodItemId(item.getFoodItem().getId());
			request.setQuantity(item.getQuantity());
			return request;
		}).toList();

		log.info("Customer {} requested reorder for order {}", customerId, order.getOrderNumber());

		return cartService.addItemsToCart(customerId, requests);
	}

	@Override
	@Transactional(readOnly = true)
	public OrderTrackingResponse getOrderTracking(Long customerId, Long orderId) {

		CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

		DeliveryAssignment assignment = deliveryAssignmentRepository.findByOrderId(orderId).orElse(null);

		String deliveryPersonName = null;
		String deliveryPersonPhone = null;

		LocalDateTime assignedAt = null;
		LocalDateTime pickedUpAt = null;
		LocalDateTime deliveryCompletedAt = null;

		String deliveryNote = null;

		if (assignment != null
				&& assignment.getAssignmentStatus() != DeliveryAssignmentStatus.REJECTED) {

			DeliveryAssignmentStatus assignmentStatus = assignment.getAssignmentStatus();
			boolean driverAccepted = assignmentStatus == DeliveryAssignmentStatus.ACCEPTED
					|| assignmentStatus == DeliveryAssignmentStatus.PICKED_UP
					|| assignmentStatus == DeliveryAssignmentStatus.DELIVERED
					|| (assignmentStatus == null && assignment.getPickedUpAt() != null);
			if (driverAccepted && assignment.getDeliveryPerson() != null) {
				deliveryPersonName = assignment.getDeliveryPerson().getFullName();
				deliveryPersonPhone = assignment.getDeliveryPerson().getPhone();
			}

			assignedAt = assignment.getAssignedAt();
			pickedUpAt = assignment.getPickedUpAt();
			deliveryCompletedAt = assignment.getDeliveredAt();
			deliveryNote = assignment.getDeliveryNote();
		}

		String deliveryAddress = order.getAddressLine1();

		if (order.getAddressLine2() != null && !order.getAddressLine2().isBlank()) {
			deliveryAddress += ", " + order.getAddressLine2();
		}

		if (order.getLandmark() != null && !order.getLandmark().isBlank()) {
			deliveryAddress += ", " + order.getLandmark();
		}

		deliveryAddress += ", " + order.getCity() + ", " + order.getState() + " - " + order.getPincode();

		boolean active = order.getStatus() != OrderStatus.DELIVERED && order.getStatus() != OrderStatus.CANCELLED
				&& order.getStatus() != OrderStatus.REJECTED;

		return OrderTrackingResponse.builder().orderNumber(order.getOrderNumber()).currentStatus(order.getStatus())
				.statusHistory(orderStatusHistoryService.getOrderTimeline(orderId)).placedAt(order.getCreatedAt())
				.acceptedAt(order.getAcceptedAt()).deliveredAt(order.getDeliveredAt())
				.cancelledAt(order.getCancelledAt()).kitchenName(order.getKitchen().getKitchenName())
				.kitchenPhone(order.getKitchen().getPhone()).deliveryAddress(deliveryAddress)
				.deliveryPersonName(deliveryPersonName).deliveryPersonPhone(deliveryPersonPhone).assignedAt(assignedAt)
				.pickedUpAt(pickedUpAt).deliveryCompletedAt(deliveryCompletedAt).deliveryNote(deliveryNote)
				.currentDriverLatitude(assignment != null ? assignment.getCurrentLatitude() : null)
				.currentDriverLongitude(assignment != null ? assignment.getCurrentLongitude() : null)
				.locationUpdatedAt(assignment != null ? assignment.getLocationUpdatedAt() : null)
				.kitchenLatitude(order.getKitchen().getLatitude()).kitchenLongitude(order.getKitchen().getLongitude())
				.deliveryLatitude(order.getDeliveryLatitude()).deliveryLongitude(order.getDeliveryLongitude())
				.active(active).build();
	}

	private void validateCouponForCheckout(Coupon coupon, Long customerId, BigDecimal subtotal, Long kitchenId) {

		LocalDateTime now = LocalDateTime.now();

		if (!Boolean.TRUE.equals(coupon.getActive())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This coupon is inactive");
		}

		if (coupon.getStartsAt() == null || coupon.getEndsAt() == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coupon validity dates are missing");
		}

		if (now.isBefore(coupon.getStartsAt())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This coupon is not active yet");
		}

		if (now.isAfter(coupon.getEndsAt())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This coupon has expired");
		}

		if (coupon.getKitchen() != null && !coupon.getKitchen().getId().equals(kitchenId)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This coupon is not valid for this kitchen");
		}

		if (coupon.getMinimumOrderAmount() == null || subtotal.compareTo(coupon.getMinimumOrderAmount()) < 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Minimum order amount for this coupon is " + coupon.getMinimumOrderAmount());
		}

		long totalUsage = couponUsageRepository.countByCouponIdAndReleasedFalse(coupon.getId());

		if (coupon.getUsageLimit() != null && totalUsage >= coupon.getUsageLimit()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coupon usage limit reached");
		}

		long customerUsage = couponUsageRepository.countByCouponIdAndCustomerIdAndReleasedFalse(coupon.getId(), customerId);

		if (coupon.getUsagePerCustomer() != null && customerUsage >= coupon.getUsagePerCustomer()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You have already used this coupon");
		}
	}

	private BigDecimal calculateCouponDiscount(Coupon coupon, BigDecimal subtotal) {

		BigDecimal discount;

		if (coupon.getDiscountType() == CouponDiscountType.PERCENTAGE) {

			discount = subtotal.multiply(coupon.getDiscountValue()).divide(BigDecimal.valueOf(100), 2,
					java.math.RoundingMode.HALF_UP);

			if (coupon.getMaximumDiscountAmount() != null) {
				discount = discount.min(coupon.getMaximumDiscountAmount());
			}

		} else {

			discount = coupon.getDiscountValue();
		}

		return discount.min(subtotal).max(BigDecimal.ZERO).setScale(2, java.math.RoundingMode.HALF_UP);
	}

}
