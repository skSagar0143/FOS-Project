
package com.fos.in.modules.messaging.repository;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.messaging.entity.ChatMessage;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

	Page<ChatMessage> findAllByConversationIdOrderByCreatedAtDescIdDesc(Long conversationId, Pageable pageable);

	boolean existsByConversationIdAndId(Long conversationId, Long messageId);

	@Query("""
			SELECT COUNT(m)
			FROM ChatMessage m
			WHERE m.conversation.id = :conversationId
			  AND m.sender.id <> :userId
			  AND (:lastReadAt IS NULL OR m.createdAt > :lastReadAt)
			""")
	long countUnreadMessages(@Param("conversationId") Long conversationId, @Param("userId") Long userId,
			@Param("lastReadAt") LocalDateTime lastReadAt);
}
