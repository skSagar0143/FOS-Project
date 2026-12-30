package com.fos.in.modules.admin.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.modules.admin.dto.AdminOrderDetailResponse;
import com.fos.in.modules.admin.dto.AdminOrderDetailResponse.CustomerInfo;
import com.fos.in.modules.admin.dto.AdminOrderDetailResponse.DeliveryInfo;
import com.fos.in.modules.admin.dto.AdminOrderDetailResponse.KitchenInfo;
import com.fos.in.modules.admin.dto.AdminOrderDetailResponse.OrderHistoryInfo;
import com.fos.in.modules.admin.dto.AdminOrderDetailResponse.OrderItemInfo;
import com.fos.in.modules.admin.dto.AdminOrderDetailResponse.PaymentInfo;
import com.fos.in.modules.admin.dto.AdminOrderDetailResponse.RefundInfo;
import com.fos.in.modules.admin.dto.AdminOrderResponse;
import com.fos.in.modules.delivery.entity.DeliveryAssignment;
import com.fos.in.modules.delivery.repository.DeliveryAssignmentRepository;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.order.repository.OrderStatusHistoryRepository;
import com.fos.in.modules.payment.entity.Payment;
import com.fos.in.modules.payment.repository.PaymentRefundRepository;
import com.fos.in.modules.payment.repository.PaymentRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AdminOrderServiceImpl implements AdminOrderService {

	private final CustomerOrderRepository orderRepository;
	private final DeliveryAssignmentRepository deliveryAssignmentRepository;
	private final PaymentRepository paymentRepository;
	private final PaymentRefundRepository refundRepository;
	private final OrderStatusHistoryRepository orderStatusHistoryRepository;

	private static final int MAX_PAGE_SIZE = 100;

	private static final List<String> ALLOWED_SORT_FIELDS = List.of("createdAt", "totalAmount", "orderNumber",
			"status");

	@Override
	public Page<AdminOrderResponse> searchOrders(String search, OrderStatus orderStatus, PaymentStatus paymentStatus,
			PaymentMethod paymentMethod, LocalDateTime startDate, LocalDateTime endDate, int page, int size,
			String sortBy, String direction) {

		validatePagination(page, size);

		if (search != null) {
			search = search.trim();

			if (search.isBlank()) {
				search = null;
			} else if (search.length() > 150) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search text cannot exceed 150 characters");
			}
		}

		if (startDate != null && endDate != null && !startDate.isBefore(endDate)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start date must be before end date");
		}

		Pageable pageable = createPageable(page, size, sortBy, direction);

		return orderRepository
				.searchAdminOrders(search, orderStatus, paymentStatus, paymentMethod, startDate, endDate, pageable)
				.map(this::toOrderResponse);
	}

	@Override
	public AdminOrderDetailResponse getOrderDetails(Long orderId) {

		CustomerOrder order = orderRepository.findById(orderId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

		List<OrderItemInfo> items = order.getItems().stream()
				.map(item -> OrderItemInfo.builder().id(item.getId()).foodName(item.getFoodName())
						.quantity(item.getQuantity()).unitPrice(item.getUnitPrice()).totalPrice(item.getTotalPrice())
						.build())
				.toList();

		List<PaymentInfo> payments = paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId).stream()
				.map(this::toPaymentInfo).toList();

		List<OrderHistoryInfo> history = orderStatusHistoryRepository.findAllByOrderIdOrderByCreatedAtAsc(orderId)
				.stream().map(record -> OrderHistoryInfo.builder().id(record.getId()).status(record.getStatus())
						.description(record.getDescription()).createdAt(record.getCreatedAt()).build())
				.toList();

		DeliveryInfo delivery = deliveryAssignmentRepository.findByOrderId(orderId).map(this::toDeliveryInfo)
				.orElse(null);

		CustomerInfo customer = CustomerInfo.builder().id(order.getCustomer().getId())
				.fullName(order.getCustomer().getFullName()).email(order.getCustomer().getEmail())
				.phone(order.getCustomer().getPhone()).build();

		KitchenInfo kitchen = KitchenInfo.builder().id(order.getKitchen().getId())
				.kitchenName(order.getKitchen().getKitchenName()).ownerName(order.getKitchen().getOwnerName())
				.email(order.getKitchen().getEmail()).phone(order.getKitchen().getPhone()).build();

		return AdminOrderDetailResponse.builder().id(order.getId()).orderNumber(order.getOrderNumber())
				.status(order.getStatus()).paymentMethod(order.getPaymentMethod())
				.paymentStatus(order.getPaymentStatus()).subtotal(order.getSubtotal())
				.deliveryFee(order.getDeliveryFee()).taxAmount(order.getTaxAmount())
				.discountAmount(order.getDiscountAmount()).totalAmount(order.getTotalAmount())
				.deliveryDistanceKm(order.getDeliveryDistanceKm()).freeDeliveryApplied(order.getFreeDeliveryApplied())
				.customerNote(order.getCustomerNote()).cancellationReason(order.getCancellationReason())
				.deliveryName(order.getDeliveryName()).deliveryPhone(order.getDeliveryPhone())
				.addressLine1(order.getAddressLine1()).addressLine2(order.getAddressLine2())
				.landmark(order.getLandmark()).city(order.getCity()).state(order.getState()).pincode(order.getPincode())
				.acceptedAt(order.getAcceptedAt()).deliveredAt(order.getDeliveredAt())
				.cancelledAt(order.getCancelledAt()).createdAt(order.getCreatedAt()).updatedAt(order.getUpdatedAt())
				.customer(customer).kitchen(kitchen).delivery(delivery).items(items).payments(payments)
				.statusHistory(history).build();
	}

	@Override
	public Page<AdminOrderResponse> getDelayedOrders(long olderThanMinutes, int page, int size) {

		validatePagination(page, size);

		if (olderThanMinutes < 1 || olderThanMinutes > 10080) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Older-than minutes must be between 1 and 10080");
		}

		LocalDateTime cutoff = LocalDateTime.now().minusMinutes(olderThanMinutes);

		List<OrderStatus> activeStatuses = List.of(OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING,
				OrderStatus.READY_FOR_PICKUP, OrderStatus.OUT_FOR_DELIVERY);

		return orderRepository.findAllByStatusInAndCreatedAtBeforeOrderByCreatedAtAsc(activeStatuses, cutoff,
				PageRequest.of(page, size)).map(this::toOrderResponse);
	}

	private AdminOrderResponse toOrderResponse(CustomerOrder order) {

		return AdminOrderResponse.builder().id(order.getId()).orderNumber(order.getOrderNumber())
				.customerName(order.getCustomer().getFullName()).customerPhone(order.getCustomer().getPhone())
				.customerEmail(order.getCustomer().getEmail()).kitchenName(order.getKitchen().getKitchenName())
				.status(order.getStatus()).paymentMethod(order.getPaymentMethod())
				.paymentStatus(order.getPaymentStatus()).subtotal(order.getSubtotal())
				.deliveryFee(order.getDeliveryFee()).taxAmount(order.getTaxAmount())
				.discountAmount(order.getDiscountAmount()).totalAmount(order.getTotalAmount())
				.createdAt(order.getCreatedAt()).build();
	}

	private DeliveryInfo toDeliveryInfo(DeliveryAssignment assignment) {

		return DeliveryInfo.builder().assignmentId(assignment.getId())
				.deliveryPersonId(assignment.getDeliveryPerson().getId())
				.deliveryPersonName(assignment.getDeliveryPerson().getFullName())
				.deliveryPersonPhone(assignment.getDeliveryPerson().getPhone()).assignedAt(assignment.getAssignedAt())
				.pickedUpAt(assignment.getPickedUpAt()).deliveredAt(assignment.getDeliveredAt())
				.deliveryNote(assignment.getDeliveryNote()).build();
	}

	private PaymentInfo toPaymentInfo(Payment payment) {

		List<RefundInfo> refunds = refundRepository.findAllByPaymentIdOrderByCreatedAtDesc(payment.getId()).stream()
				.map(refund -> RefundInfo.builder().id(refund.getId()).providerRefundId(refund.getProviderRefundId())
						.amount(refund.getAmount()).currency(refund.getCurrency())
						.refundStatus(refund.getRefundStatus()).reason(refund.getReason())
						.failureReason(refund.getFailureReason()).processedAt(refund.getProcessedAt())
						.createdAt(refund.getCreatedAt()).build())
				.toList();

		return PaymentInfo.builder().id(payment.getId()).paymentMethod(payment.getPaymentMethod())
				.paymentStatus(payment.getPaymentStatus()).amount(payment.getAmount()).currency(payment.getCurrency())
				.paymentProvider(payment.getPaymentProvider()).providerOrderId(payment.getProviderOrderId())
				.providerPaymentId(payment.getProviderPaymentId()).failureReason(payment.getFailureReason())
				.paidAt(payment.getPaidAt()).failedAt(payment.getFailedAt()).createdAt(payment.getCreatedAt())
				.refunds(refunds).build();
	}

	private Pageable createPageable(int page, int size, String sortBy, String direction) {

		String field = sortBy == null || sortBy.isBlank() ? "createdAt" : sortBy;

		if (!ALLOWED_SORT_FIELDS.contains(field)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid sort field");
		}

		Sort.Direction sortDirection;

		try {
			sortDirection = Sort.Direction.fromString(direction == null ? "DESC" : direction);
		} catch (IllegalArgumentException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid sort direction");
		}

		return PageRequest.of(page, size, Sort.by(sortDirection, field));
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