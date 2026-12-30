package com.fos.in.modules.order.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;
import com.fos.in.modules.kitchen.repository.KitchenMemberRepository;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.messaging.enums.NotificationType;
import com.fos.in.modules.messaging.service.NotificationService;
import com.fos.in.modules.order.dto.OrderResponse;
import com.fos.in.modules.order.dto.RejectOrderRequest;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.mapper.OrderMapper;
import com.fos.in.modules.order.repository.CustomerOrderRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class KitchenOrderServiceImpl implements KitchenOrderService {

	private final CustomerOrderRepository customerOrderRepository;
	private final OrderMapper orderMapper;
	private final OrderStatusHistoryService orderStatusHistoryService;
	private final NotificationService notificationService;
	private final KitchenRepository kitchenRepository;
	private final KitchenMemberRepository kitchenMemberRepository;

	@Override
	@Transactional(readOnly = true)
	public List<OrderResponse> getOrders(Long kitchenId, Long userId, OrderStatus status, String search,
			LocalDateTime startDate, LocalDateTime endDate) {
		validateKitchenAccess(kitchenId, userId);
		if (startDate != null && endDate != null && !startDate.isBefore(endDate)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End date must be after start date");
		}
		String normalizedSearch = search == null || search.isBlank() ? null : search.trim();
		return customerOrderRepository.findKitchenOrders(kitchenId, status, normalizedSearch, startDate, endDate)
				.stream().map(orderMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public OrderResponse getOrderDetails(Long kitchenId, Long orderId, Long userId) {
		validateKitchenAccess(kitchenId, userId);
		return orderMapper.toResponse(getOrderOrThrow(kitchenId, orderId));
	}

	@Override
	public OrderResponse acceptOrder(Long kitchenId, Long orderId, Long userId) {
		validateKitchenAccess(kitchenId, userId);
		CustomerOrder order = getOrderOrThrow(kitchenId, orderId);
		validateStatus(order, OrderStatus.PLACED);
		order.setStatus(OrderStatus.ACCEPTED);
		order.setAcceptedAt(LocalDateTime.now());
		orderStatusHistoryService.recordStatusChange(order, OrderStatus.ACCEPTED, "Order accepted by kitchen");
		CustomerOrder savedOrder = customerOrderRepository.save(order);
		notificationService.createNotification(savedOrder.getCustomer().getId(), "Order accepted",
				"Good news! Your order " + savedOrder.getOrderNumber() + " has been accepted by the kitchen.",
				NotificationType.ORDER_ACCEPTED, "ORDER", savedOrder.getId());
		log.info("Order {} accepted by kitchen {}", savedOrder.getOrderNumber(), kitchenId);
		return orderMapper.toResponse(savedOrder);
	}

	@Override
	public OrderResponse rejectOrder(Long kitchenId, Long orderId, Long userId, RejectOrderRequest request) {
		validateKitchenAccess(kitchenId, userId);
		CustomerOrder order = getOrderOrThrow(kitchenId, orderId);
		validateStatus(order, OrderStatus.PLACED);
		String reason = request.getReason().trim();
		order.setStatus(OrderStatus.REJECTED);
		order.setCancellationReason(reason);
		order.setCancelledAt(LocalDateTime.now());
		orderStatusHistoryService.recordStatusChange(order, OrderStatus.REJECTED, "Order rejected by kitchen: " + reason);
		CustomerOrder savedOrder = customerOrderRepository.save(order);
		notificationService.createNotification(savedOrder.getCustomer().getId(), "Order rejected",
				"Unfortunately, your order " + savedOrder.getOrderNumber() + " was rejected by the kitchen. Reason: " + reason,
				NotificationType.ORDER_REJECTED, "ORDER", savedOrder.getId());
		log.info("Order {} rejected by kitchen {}", savedOrder.getOrderNumber(), kitchenId);
		return orderMapper.toResponse(savedOrder);
	}

	@Override
	public OrderResponse startPreparation(Long kitchenId, Long orderId, Long userId) {
		validateKitchenAccess(kitchenId, userId);
		CustomerOrder order = getOrderOrThrow(kitchenId, orderId);
		validateStatus(order, OrderStatus.ACCEPTED);
		order.setStatus(OrderStatus.PREPARING);
		orderStatusHistoryService.recordStatusChange(order, OrderStatus.PREPARING, "Kitchen started preparing the order");
		CustomerOrder savedOrder = customerOrderRepository.save(order);
		notificationService.createNotification(savedOrder.getCustomer().getId(), "Order preparation started",
				"The kitchen has started preparing your order " + savedOrder.getOrderNumber() + ".",
				NotificationType.ORDER_PREPARING, "ORDER", savedOrder.getId());
		log.info("Preparation started for order {} in kitchen {}", savedOrder.getOrderNumber(), kitchenId);
		return orderMapper.toResponse(savedOrder);
	}

	@Override
	public OrderResponse markReadyForPickup(Long kitchenId, Long orderId, Long userId) {
		validateKitchenAccess(kitchenId, userId);
		CustomerOrder order = getOrderOrThrow(kitchenId, orderId);
		validateStatus(order, OrderStatus.PREPARING);
		order.setStatus(OrderStatus.READY_FOR_PICKUP);
		orderStatusHistoryService.recordStatusChange(order, OrderStatus.READY_FOR_PICKUP, "Order is ready for pickup");
		CustomerOrder savedOrder = customerOrderRepository.save(order);
		notificationService.createNotification(savedOrder.getCustomer().getId(), "Order ready for pickup",
				"Your order " + savedOrder.getOrderNumber() + " is ready and waiting for delivery pickup.",
				NotificationType.ORDER_READY_FOR_PICKUP, "ORDER", savedOrder.getId());
		log.info("Order {} is ready for pickup in kitchen {}", savedOrder.getOrderNumber(), kitchenId);
		return orderMapper.toResponse(savedOrder);
	}

	private void validateKitchenAccess(Long kitchenId, Long userId) {
		boolean owner = kitchenRepository.existsByIdAndOwnerId(kitchenId, userId);
		boolean manager = kitchenMemberRepository.existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(
				kitchenId, userId, KitchenMemberStatus.ACTIVE, KitchenMemberRole.KITCHEN_MANAGER);
		boolean staff = kitchenMemberRepository.existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(
				kitchenId, userId, KitchenMemberStatus.ACTIVE, KitchenMemberRole.KITCHEN_STAFF);
		if (!owner && !manager && !staff) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this kitchen");
		}
	}

	private CustomerOrder getOrderOrThrow(Long kitchenId, Long orderId) {
		return customerOrderRepository.findByIdAndKitchenId(orderId, kitchenId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found in this kitchen"));
	}

	private void validateStatus(CustomerOrder order, OrderStatus expectedStatus) {
		if (order.getStatus() != expectedStatus) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Order cannot be updated. Current status: "
					+ order.getStatus() + ", expected status: " + expectedStatus);
		}
	}
}
