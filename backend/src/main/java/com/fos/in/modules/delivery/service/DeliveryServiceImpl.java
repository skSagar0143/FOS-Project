package com.fos.in.modules.delivery.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.modules.delivery.dto.AssignDeliveryRequest;
import com.fos.in.modules.delivery.dto.DeliveryAssignmentResponse;
import com.fos.in.modules.delivery.dto.KitchenDeliveryPersonResponse;
import com.fos.in.modules.delivery.entity.DeliveryAssignment;
import com.fos.in.modules.delivery.mapper.DeliveryAssignmentMapper;
import com.fos.in.modules.delivery.repository.DeliveryAssignmentRepository;
import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;
import com.fos.in.modules.kitchen.repository.KitchenMemberRepository;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.messaging.enums.NotificationType;
import com.fos.in.modules.messaging.service.ConversationService;
import com.fos.in.modules.messaging.service.NotificationService;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.order.service.OrderStatusHistoryService;
import com.fos.in.modules.payment.dto.PaymentResponse;
import com.fos.in.modules.payment.service.PaymentService;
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
public class DeliveryServiceImpl implements DeliveryService {

	private final DeliveryAssignmentRepository deliveryAssignmentRepository;
	private final KitchenRepository kitchenRepository;
	private final KitchenMemberRepository kitchenMemberRepository;
	private final CustomerOrderRepository customerOrderRepository;
	private final UserRepository userRepository;
	private final DeliveryAssignmentMapper deliveryAssignmentMapper;
	private final PaymentService paymentService;
	private final OrderStatusHistoryService orderStatusHistoryService;
	private final ConversationService conversationService;
	private final NotificationService notificationService;

	@Override
	public DeliveryAssignmentResponse assignDelivery(Long orderId, Long kitchenId, Long userId, AssignDeliveryRequest request) {

		validateKitchenAccess(kitchenId, userId);
		CustomerOrder order = getOrderOrThrow(orderId);
		if (!order.getKitchen().getId().equals(kitchenId)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found in this kitchen");
		}

		if (order.getStatus() != OrderStatus.READY_FOR_PICKUP) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Only ready orders can be assigned for delivery");
		}

		if (deliveryAssignmentRepository.existsByOrderId(orderId)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Delivery has already been assigned to this order");
		}

		User deliveryPerson = getUserOrThrow(request.getDeliveryPersonId());

		if (deliveryPerson.getRole() != UserRole.DELIVERY_PERSON || deliveryPerson.getStatus() != UserStatus.ACTIVE) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected user is not an active delivery person");
		}

		DeliveryAssignment assignment = new DeliveryAssignment();
		assignment.setOrder(order);
		assignment.setDeliveryPerson(deliveryPerson);

		DeliveryAssignment savedAssignment = deliveryAssignmentRepository.save(assignment);

		conversationService.addDeliveryPerson(order.getId());

		log.info("Order {} assigned to delivery person {}", order.getOrderNumber(), deliveryPerson.getId());

		return deliveryAssignmentMapper.toResponse(savedAssignment);
	}


	@Override
	@Transactional(readOnly = true)
	public List<DeliveryAssignmentResponse> getKitchenDeliveries(Long kitchenId, Long userId) {
		validateKitchenAccess(kitchenId, userId);
		return deliveryAssignmentRepository.findAllByOrder_Kitchen_IdOrderByAssignedAtDesc(kitchenId).stream()
				.map(deliveryAssignmentMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<KitchenDeliveryPersonResponse> getKitchenDeliveryPeople(Long kitchenId, Long userId) {
		validateKitchenAccess(kitchenId, userId);
		return userRepository.findAllByRoleAndStatus(UserRole.DELIVERY_PERSON, UserStatus.ACTIVE).stream()
				.map(person -> new KitchenDeliveryPersonResponse(person.getId(), person.getFullName(),
						person.getEmail(), person.getPhone()))
				.toList();
	}

	private void validateKitchenAccess(Long kitchenId, Long userId) {
		boolean owner = kitchenRepository.existsByIdAndOwnerId(kitchenId, userId);
		boolean manager = kitchenMemberRepository.existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(
				kitchenId, userId, KitchenMemberStatus.ACTIVE, KitchenMemberRole.KITCHEN_MANAGER);
		if (!owner && !manager) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this kitchen");
		}
	}

	@Override
	@Transactional(readOnly = true)
	public List<DeliveryAssignmentResponse> getMyDeliveries(Long deliveryPersonId) {

		return deliveryAssignmentRepository.findAllByDeliveryPersonIdOrderByAssignedAtDesc(deliveryPersonId).stream()
				.map(deliveryAssignmentMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<DeliveryAssignmentResponse> getMyActiveDeliveries(Long deliveryPersonId) {

		return deliveryAssignmentRepository
				.findAllByDeliveryPersonIdAndDeliveredAtIsNullOrderByAssignedAtDesc(deliveryPersonId).stream()
				.map(deliveryAssignmentMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public DeliveryAssignmentResponse getDeliveryDetails(Long deliveryPersonId, Long assignmentId) {

		DeliveryAssignment assignment = getAssignmentOrThrow(assignmentId);

		validateDeliveryOwnership(assignment, deliveryPersonId);

		return deliveryAssignmentMapper.toResponse(assignment);
	}

	@Override
	public DeliveryAssignmentResponse pickupOrder(Long deliveryPersonId, Long assignmentId) {

		DeliveryAssignment assignment = getAssignmentOrThrow(assignmentId);

		validateDeliveryOwnership(assignment, deliveryPersonId);

		CustomerOrder order = assignment.getOrder();

		if (order.getStatus() != OrderStatus.READY_FOR_PICKUP) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is not ready for pickup");
		}

		assignment.setPickedUpAt(LocalDateTime.now());

		order.setStatus(OrderStatus.OUT_FOR_DELIVERY);

		orderStatusHistoryService.recordStatusChange(order, OrderStatus.OUT_FOR_DELIVERY,
				"Delivery person picked up the order");

		DeliveryAssignment savedAssignment = deliveryAssignmentRepository.save(assignment);

		customerOrderRepository.save(order);

		notificationService.createNotification(order.getCustomer().getId(), "Order picked up",
				"Your order " + order.getOrderNumber() + " has been picked up and is on its way!",
				NotificationType.ORDER_OUT_FOR_DELIVERY, "ORDER", order.getId());

		log.info("Order {} picked up for delivery", order.getOrderNumber());

		return deliveryAssignmentMapper.toResponse(savedAssignment);
	}

	@Override
	public DeliveryAssignmentResponse completeDelivery(Long deliveryPersonId, Long assignmentId, String deliveryNote) {

		DeliveryAssignment assignment = getAssignmentOrThrow(assignmentId);

		validateDeliveryOwnership(assignment, deliveryPersonId);

		CustomerOrder order = assignment.getOrder();

		if (order.getStatus() != OrderStatus.OUT_FOR_DELIVERY) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is not currently out for delivery");
		}

		LocalDateTime deliveredAt = LocalDateTime.now();

		assignment.setDeliveredAt(deliveredAt);
		assignment.setDeliveryNote(deliveryNote);

		order.setStatus(OrderStatus.DELIVERED);
		order.setDeliveredAt(deliveredAt);

		orderStatusHistoryService.recordStatusChange(order, OrderStatus.DELIVERED, "Order delivered successfully");

		DeliveryAssignment savedAssignment = deliveryAssignmentRepository.save(assignment);

		customerOrderRepository.save(order);

		notificationService.createNotification(order.getCustomer().getId(), "Order delivered",
				"Your order " + order.getOrderNumber() + " has been delivered successfully. Enjoy your meal!",
				NotificationType.ORDER_DELIVERED, "ORDER", order.getId());

		log.info("Order {} delivered successfully", order.getOrderNumber());

		return deliveryAssignmentMapper.toResponse(savedAssignment);
	}

	private CustomerOrder getOrderOrThrow(Long orderId) {

		return customerOrderRepository.findById(orderId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
	}

	private User getUserOrThrow(Long userId) {

		return userRepository.findById(userId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Delivery person not found"));
	}

	private DeliveryAssignment getAssignmentOrThrow(Long assignmentId) {

		return deliveryAssignmentRepository.findById(assignmentId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Delivery assignment not found"));
	}

	private void validateDeliveryOwnership(DeliveryAssignment assignment, Long deliveryPersonId) {

		if (!assignment.getDeliveryPerson().getId().equals(deliveryPersonId)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to access this delivery");
		}
	}

	@Override
	@Transactional
	public PaymentResponse collectCash(Long assignmentId, Long deliveryPersonId) {

		DeliveryAssignment assignment = deliveryAssignmentRepository.findById(assignmentId)
				.orElseThrow(() -> new IllegalStateException("Delivery assignment not found"));

		if (!assignment.getDeliveryPerson().getId().equals(deliveryPersonId)) {
			throw new IllegalStateException("You are not authorized to collect payment for this assignment");
		}

		CustomerOrder order = assignment.getOrder();

		return paymentService.confirmCodPayment(order);
	}
}