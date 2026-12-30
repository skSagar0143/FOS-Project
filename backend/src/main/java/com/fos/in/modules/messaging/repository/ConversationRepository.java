
package com.fos.in.modules.messaging.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.messaging.entity.Conversation;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

	Optional<Conversation> findByOrderId(Long orderId);

	boolean existsByOrderId(Long orderId);
}
