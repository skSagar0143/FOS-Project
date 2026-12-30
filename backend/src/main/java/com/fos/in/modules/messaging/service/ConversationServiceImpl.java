
package com.fos.in.modules.messaging.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.delivery.entity.DeliveryAssignment;
import com.fos.in.modules.delivery.repository.DeliveryAssignmentRepository;
import com.fos.in.modules.messaging.dto.ConversationParticipantResponse;
import com.fos.in.modules.messaging.dto.ConversationResponse;
import com.fos.in.modules.messaging.entity.Conversation;
import com.fos.in.modules.messaging.entity.ConversationParticipant;
import com.fos.in.modules.messaging.enums.ConversationStatus;
import com.fos.in.modules.messaging.repository.ChatMessageRepository;
import com.fos.in.modules.messaging.repository.ConversationParticipantRepository;
import com.fos.in.modules.messaging.repository.ConversationRepository;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class ConversationServiceImpl implements ConversationService {

	private final ConversationRepository conversationRepository;
	private final ConversationParticipantRepository participantRepository;
	private final CustomerOrderRepository orderRepository;
	private final DeliveryAssignmentRepository deliveryAssignmentRepository;
	private final ChatMessageRepository chatMessageRepository;

	@Override
	public Conversation createConversation(Long orderId) {

		CustomerOrder order = orderRepository.findById(orderId)
				.orElseThrow(() -> new IllegalArgumentException("Order not found"));

		Conversation existing = conversationRepository.findByOrderId(orderId).orElse(null);

		if (existing != null) {
			return existing;
		}

		if (order.getKitchen() == null || order.getKitchen().getOwner() == null) {
			throw new IllegalStateException("Order kitchen or kitchen owner is not configured");
		}

		Conversation conversation = new Conversation();
		conversation.setOrder(order);
		conversation.setStatus(ConversationStatus.OPEN);

		conversation = conversationRepository.save(conversation);

		addParticipant(conversation, order.getCustomer());

		// Add only this order's kitchen owner.
		addParticipant(conversation, order.getKitchen().getOwner());

		log.info("Conversation created. orderId={}, conversationId={}", orderId, conversation.getId());

		return conversation;
	}

	@Override
	public Conversation addDeliveryPerson(Long orderId) {

		Conversation conversation = conversationRepository.findByOrderId(orderId)
				.orElseThrow(() -> new IllegalArgumentException("Conversation not found"));

		if (conversation.getStatus() != ConversationStatus.OPEN) {
			throw new IllegalStateException("Conversation is closed");
		}

		DeliveryAssignment assignment = deliveryAssignmentRepository.findByOrderId(orderId)
				.orElseThrow(() -> new IllegalArgumentException("Delivery assignment not found"));

		User deliveryPerson = assignment.getDeliveryPerson();

		if (deliveryPerson == null || deliveryPerson.getRole() != UserRole.DELIVERY_PERSON) {
			throw new IllegalStateException("Invalid delivery person assignment");
		}

		addParticipant(conversation, deliveryPerson);

		log.info("Delivery person added to conversation. orderId={}, userId={}", orderId, deliveryPerson.getId());

		return conversation;
	}

	@Override
	public void removeDeliveryPerson(Long orderId, Long deliveryPersonId) {
		Conversation conversation = conversationRepository.findByOrderId(orderId)
				.orElseThrow(() -> new IllegalArgumentException("Conversation not found"));
		ConversationParticipant participant = participantRepository
				.findByConversationIdAndUserId(conversation.getId(), deliveryPersonId).orElse(null);
		if (participant != null && participant.getUser().getRole() == UserRole.DELIVERY_PERSON) {
			participantRepository.delete(participant);
			log.info("Delivery person removed from conversation. orderId={}, userId={}", orderId, deliveryPersonId);
		}
	}

	@Override
	@Transactional(readOnly = true)
	public Conversation getConversationForUser(Long orderId, Long userId) {

		Conversation conversation = conversationRepository.findByOrderId(orderId)
				.orElseThrow(() -> new IllegalArgumentException("Conversation not found"));

		boolean isParticipant = participantRepository.existsByConversationIdAndUserId(conversation.getId(), userId);

		if (!isParticipant) {
			throw new AccessDeniedException("You are not a participant in this conversation");
		}

		return conversation;
	}

	@Override
	public void closeConversation(Long orderId, Long userId) {

		Conversation conversation = conversationRepository.findByOrderId(orderId)
				.orElseThrow(() -> new IllegalArgumentException("Conversation not found"));

		if (conversation.getOrder() == null || conversation.getOrder().getKitchen() == null
				|| conversation.getOrder().getKitchen().getOwner() == null) {
			throw new IllegalStateException("Conversation kitchen owner is not configured");
		}

		Long ownerId = conversation.getOrder().getKitchen().getOwner().getId();

		if (!ownerId.equals(userId)) {
			throw new AccessDeniedException("Only the kitchen owner can close this conversation");
		}

		if (conversation.getStatus() == ConversationStatus.CLOSED) {
			return;
		}

		conversation.setStatus(ConversationStatus.CLOSED);
		conversationRepository.save(conversation);

		log.info("Conversation closed. orderId={}, userId={}", orderId, userId);
	}

	private void addParticipant(Conversation conversation, User user) {

		if (user == null || user.getId() == null) {
			throw new IllegalArgumentException("Conversation participant is required");
		}

		boolean alreadyParticipant = participantRepository.existsByConversationIdAndUserId(conversation.getId(),
				user.getId());

		if (alreadyParticipant) {
			return;
		}

		ConversationParticipant participant = new ConversationParticipant();

		participant.setConversation(conversation);
		participant.setUser(user);
		participant.setJoinedAt(LocalDateTime.now());

		participantRepository.save(participant);
	}

	@Override
	@Transactional(readOnly = true)
	public List<ConversationResponse> getMyConversations(Long userId) {

		return participantRepository.findUserConversations(userId).stream()
				.map(participant -> toConversationResponse(participant.getConversation(), userId,
						participant.getLastReadAt()))
				.toList();
	}

	@Override
	@Transactional(readOnly = true)
	public ConversationResponse getConversationDetails(Long orderId, Long userId) {

		Conversation conversation = getConversationForUser(orderId, userId);

		ConversationParticipant participant = participantRepository
				.findByConversationIdAndUserId(conversation.getId(), userId)
				.orElseThrow(() -> new AccessDeniedException("You are not a participant in this conversation"));

		return toConversationResponse(conversation, userId, participant.getLastReadAt());
	}

	private ConversationResponse toConversationResponse(Conversation conversation, Long userId,
			LocalDateTime lastReadAt) {

		List<ConversationParticipantResponse> participants = participantRepository
				.findAllByConversationId(conversation.getId()).stream()
				.map(participant -> ConversationParticipantResponse.builder().userId(participant.getUser().getId())
						.fullName(participant.getUser().getFullName()).role(participant.getUser().getRole().name())
						.build())
				.toList();

		long unreadCount = chatMessageRepository.countUnreadMessages(conversation.getId(), userId, lastReadAt);

		return ConversationResponse.builder().id(conversation.getId()).orderId(conversation.getOrder().getId())
				.orderNumber(conversation.getOrder().getOrderNumber()).status(conversation.getStatus())
				.participants(participants).lastMessageAt(conversation.getLastMessageAt())
				.createdAt(conversation.getCreatedAt()).unreadCount(unreadCount).build();
	}
}
