package com.fos.in.modules.delivery.service;

import java.math.BigDecimal;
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
import com.fos.in.modules.delivery.enums.DeliveryAssignmentStatus;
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
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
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
		if (order.getPaymentMethod() == PaymentMethod.ONLINE && order.getPaymentStatus() != PaymentStatus.PAID) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Online payment must be completed before assigning delivery");
		}

		User deliveryPerson = getUserOrThrow(request.getDeliveryPersonId());

		if (deliveryPerson.getRole() != UserRole.DELIVERY_PERSON || deliveryPerson.getStatus() != UserStatus.ACTIVE
				|| !Boolean.TRUE.equals(deliveryPerson.getDeliveryAvailable())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected user is not an active delivery person");
		}

		DeliveryAssignment assignment = deliveryAssignmentRepository.findByOrderId(orderId).orElse(null);
		if (assignment != null) {
			DeliveryAssignmentStatus currentStatus = assignment.getAssignmentStatus() == null
					? DeliveryAssignmentStatus.ASSIGNED : assignment.getAssignmentStatus();
			if (currentStatus != DeliveryAssignmentStatus.REJECTED) {
				throw new ResponseStatusException(HttpStatus.CONFLICT, "Delivery has already been assigned to this order");
			}
			assignment.setDeliveryPerson(deliveryPerson);
			assignment.setAssignedAt(LocalDateTime.now());
			assignment.setAssignmentStatus(DeliveryAssignmentStatus.ASSIGNED);
			assignment.setRejectionReason(null);
			assignment.setRejectedAt(null);
			assignment.setAcceptedAt(null);
			assignment.setPickedUpAt(null);
			assignment.setDeliveredAt(null);
			assignment.setDeliveryNote(null);
		} else {
			assignment = new DeliveryAssignment();
			assignment.setOrder(order);
			assignment.setDeliveryPerson(deliveryPerson);
			assignment.setAssignmentStatus(DeliveryAssignmentStatus.ASSIGNED);
		}

		DeliveryAssignment savedAssignment = deliveryAssignmentRepository.save(assignment);

		conversationService.createConversation(order.getId());
		conversationService.addDeliveryPerson(order.getId());
		notificationService.createNotification(deliveryPerson.getId(), "New delivery assignment",
				"Order " + order.getOrderNumber() + " is ready for pickup. Please review and respond to the assignment.",
				NotificationType.ORDER_READY_FOR_PICKUP, "ORDER", order.getId());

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
						person.getEmail(), person.getPhone(), Boolean.TRUE.equals(person.getDeliveryAvailable())))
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
	public boolean getMyAvailability(Long deliveryPersonId) {
		User deliveryPerson = getUserOrThrow(deliveryPersonId);
		if (deliveryPerson.getRole() != UserRole.DELIVERY_PERSON || deliveryPerson.getStatus() != UserStatus.ACTIVE) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "An active delivery partner account is required");
		}
		return Boolean.TRUE.equals(deliveryPerson.getDeliveryAvailable());
	}

	@Override
	public boolean updateMyAvailability(Long deliveryPersonId, boolean available) {
		User deliveryPerson = getUserOrThrow(deliveryPersonId);
		if (deliveryPerson.getRole() != UserRole.DELIVERY_PERSON || deliveryPerson.getStatus() != UserStatus.ACTIVE) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "An active delivery partner account is required");
		}
		deliveryPerson.setDeliveryAvailable(available);
		userRepository.save(deliveryPerson);
		log.info("Delivery partner {} availability changed to {}", deliveryPersonId, available);
		return available;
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
				.filter(assignment -> assignment.getAssignmentStatus() != DeliveryAssignmentStatus.REJECTED)
				.filter(assignment -> assignment.getOrder().getStatus() != OrderStatus.CANCELLED
						&& assignment.getOrder().getStatus() != OrderStatus.REJECTED
						&& assignment.getOrder().getStatus() != OrderStatus.DELIVERED)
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
	public DeliveryAssignmentResponse respondToAssignment(Long deliveryPersonId, Long assignmentId, boolean accepted,
			String reason) {

		DeliveryAssignment assignment = getAssignmentOrThrow(assignmentId);
		validateDeliveryOwnership(assignment, deliveryPersonId);
		CustomerOrder order = assignment.getOrder();
		DeliveryAssignmentStatus currentStatus = assignment.getAssignmentStatus() == null
				? DeliveryAssignmentStatus.ASSIGNED : assignment.getAssignmentStatus();

		if (currentStatus != DeliveryAssignmentStatus.ASSIGNED) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "This assignment has already been responded to");
		}
		if (order.getStatus() != OrderStatus.READY_FOR_PICKUP) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "This order is no longer available for delivery");
		}

		if (accepted) {
			assignment.setAssignmentStatus(DeliveryAssignmentStatus.ACCEPTED);
			assignment.setAcceptedAt(LocalDateTime.now());
			notificationService.createNotification(order.getCustomer().getId(), "Delivery partner assigned",
					"A delivery partner has accepted your order " + order.getOrderNumber() + ".",
					NotificationType.GENERAL, "ORDER", order.getId());
			log.info("Delivery assignment {} accepted by delivery person {}", assignmentId, deliveryPersonId);
		} else {
			assignment.setAssignmentStatus(DeliveryAssignmentStatus.REJECTED);
			assignment.setRejectedAt(LocalDateTime.now());
			assignment.setRejectionReason(reason == null || reason.isBlank()
					? "Delivery person declined the assignment" : reason.trim());
			conversationService.removeDeliveryPerson(order.getId(), deliveryPersonId);
			notificationService.createNotification(order.getKitchen().getOwner().getId(), "Delivery assignment declined",
					"The delivery person declined order " + order.getOrderNumber() + ". Please assign another driver.",
					NotificationType.GENERAL, "ORDER", order.getId());
			log.info("Delivery assignment {} rejected by delivery person {}", assignmentId, deliveryPersonId);
		}
		return deliveryAssignmentMapper.toResponse(deliveryAssignmentRepository.save(assignment));
	}

	@Override
	public DeliveryAssignmentResponse pickupOrder(Long deliveryPersonId, Long assignmentId) {

		DeliveryAssignment assignment = getAssignmentOrThrow(assignmentId);

		validateDeliveryOwnership(assignment, deliveryPersonId);

		CustomerOrder order = assignment.getOrder();

		DeliveryAssignmentStatus assignmentStatus = assignment.getAssignmentStatus() == null
				? DeliveryAssignmentStatus.ASSIGNED : assignment.getAssignmentStatus();
		if (assignmentStatus != DeliveryAssignmentStatus.ACCEPTED) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Accept this delivery before pickup");
		}
		if (order.getStatus() != OrderStatus.READY_FOR_PICKUP) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is not ready for pickup");
		}
		if (order.getPaymentMethod() == PaymentMethod.ONLINE && order.getPaymentStatus() != PaymentStatus.PAID) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Online payment must be completed before pickup");
		}

		assignment.setPickedUpAt(LocalDateTime.now());
		assignment.setAssignmentStatus(DeliveryAssignmentStatus.PICKED_UP);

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

		if (assignment.getAssignmentStatus() != DeliveryAssignmentStatus.PICKED_UP
				|| order.getStatus() != OrderStatus.OUT_FOR_DELIVERY) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Pick up this order before completing delivery");
		}
		if (order.getPaymentStatus() != PaymentStatus.PAID) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Complete or collect the payment before marking this order delivered");
		}

		LocalDateTime deliveredAt = LocalDateTime.now();

		assignment.setDeliveredAt(deliveredAt);
		assignment.setAssignmentStatus(DeliveryAssignmentStatus.DELIVERED);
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
	public void updateMyLocation(Long deliveryPersonId, Long assignmentId, BigDecimal latitude, BigDecimal longitude) {
		DeliveryAssignment assignment = getAssignmentOrThrow(assignmentId);
		validateDeliveryOwnership(assignment, deliveryPersonId);
		if (assignment.getAssignmentStatus() != DeliveryAssignmentStatus.PICKED_UP
				|| assignment.getOrder().getStatus() != OrderStatus.OUT_FOR_DELIVERY) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Location can only be shared during an active delivery");
		}
		assignment.setCurrentLatitude(latitude);
		assignment.setCurrentLongitude(longitude);
		assignment.setLocationUpdatedAt(LocalDateTime.now());
		deliveryAssignmentRepository.save(assignment);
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
		if (assignment.getAssignmentStatus() != DeliveryAssignmentStatus.PICKED_UP) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Cash can only be collected after pickup and while out for delivery");
		}

		return paymentService.confirmCodPayment(order);
	}
}