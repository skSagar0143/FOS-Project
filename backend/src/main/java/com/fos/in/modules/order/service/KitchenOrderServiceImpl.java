package com.fos.in.modules.order.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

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

	@Override
	@Transactional(readOnly = true)
	public List<OrderResponse> getAllOrders() {

		return customerOrderRepository.findAllByOrderByCreatedAtDesc().stream().map(orderMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<OrderResponse> getOrdersByStatus(OrderStatus status) {

		return customerOrderRepository.findAllByStatusOrderByCreatedAtAsc(status).stream().map(orderMapper::toResponse)
				.toList();
	}

	@Override
	@Transactional(readOnly = true)
	public OrderResponse getOrderDetails(Long orderId) {

		CustomerOrder order = getOrderOrThrow(orderId);

		return orderMapper.toResponse(order);
	}

	@Override
	public OrderResponse acceptOrder(Long orderId) {

		CustomerOrder order = getOrderOrThrow(orderId);

		validateStatus(order, OrderStatus.PLACED);

		order.setStatus(OrderStatus.ACCEPTED);
		order.setAcceptedAt(LocalDateTime.now());

		orderStatusHistoryService.recordStatusChange(order, OrderStatus.ACCEPTED, "Order accepted by kitchen");

		CustomerOrder savedOrder = customerOrderRepository.save(order);

		notificationService.createNotification(savedOrder.getCustomer().getId(), "Order accepted",
				"Good news! Your order " + savedOrder.getOrderNumber() + " has been accepted by the kitchen.",
				NotificationType.ORDER_ACCEPTED, "ORDER", savedOrder.getId());

		log.info("Order {} accepted by kitchen", savedOrder.getOrderNumber());

		return orderMapper.toResponse(savedOrder);
	}

	@Override
	public OrderResponse rejectOrder(Long orderId, RejectOrderRequest request) {

		CustomerOrder order = getOrderOrThrow(orderId);

		validateStatus(order, OrderStatus.PLACED);

		order.setStatus(OrderStatus.REJECTED);
		order.setCancellationReason(request.getReason().trim());
		order.setCancelledAt(LocalDateTime.now());

		orderStatusHistoryService.recordStatusChange(order, OrderStatus.REJECTED,
				"Order rejected by kitchen: " + request.getReason().trim());

		CustomerOrder savedOrder = customerOrderRepository.save(order);

		notificationService
				.createNotification(savedOrder.getCustomer().getId(), "Order rejected",
						"Unfortunately, your order " + savedOrder.getOrderNumber()
								+ " was rejected by the kitchen. Reason: " + request.getReason().trim(),
						NotificationType.ORDER_REJECTED, "ORDER", savedOrder.getId());

		log.info("Order {} rejected by kitchen", savedOrder.getOrderNumber());

		return orderMapper.toResponse(savedOrder);
	}

	@Override
	public OrderResponse startPreparation(Long orderId) {

		CustomerOrder order = getOrderOrThrow(orderId);

		validateStatus(order, OrderStatus.ACCEPTED);

		order.setStatus(OrderStatus.PREPARING);

		orderStatusHistoryService.recordStatusChange(order, OrderStatus.PREPARING,
				"Kitchen started preparing the order");

		CustomerOrder savedOrder = customerOrderRepository.save(order);

		notificationService.createNotification(savedOrder.getCustomer().getId(), "Order preparation started",
				"The kitchen has started preparing your order " + savedOrder.getOrderNumber() + ".",
				NotificationType.ORDER_PREPARING, "ORDER", savedOrder.getId());

		log.info("Preparation started for order {}", savedOrder.getOrderNumber());

		return orderMapper.toResponse(savedOrder);
	}

	@Override
	public OrderResponse markReadyForPickup(Long orderId) {

		CustomerOrder order = getOrderOrThrow(orderId);

		validateStatus(order, OrderStatus.PREPARING);

		order.setStatus(OrderStatus.READY_FOR_PICKUP);

		orderStatusHistoryService.recordStatusChange(order, OrderStatus.READY_FOR_PICKUP, "Order is ready for pickup");

		CustomerOrder savedOrder = customerOrderRepository.save(order);

		notificationService.createNotification(savedOrder.getCustomer().getId(), "Order ready for pickup",
				"Your order " + savedOrder.getOrderNumber() + " is ready and waiting for delivery pickup.",
				NotificationType.ORDER_READY_FOR_PICKUP, "ORDER", savedOrder.getId());

		log.info("Order {} is ready for pickup", savedOrder.getOrderNumber());

		return orderMapper.toResponse(savedOrder);
	}

	private CustomerOrder getOrderOrThrow(Long orderId) {

		return customerOrderRepository.findById(orderId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
	}

	private void validateStatus(CustomerOrder order, OrderStatus expectedStatus) {

		if (order.getStatus() != expectedStatus) {

			throw new ResponseStatusException(HttpStatus.CONFLICT, "Order cannot be updated. Current status: "
					+ order.getStatus() + ", expected status: " + expectedStatus);
		}
	}
}