
package com.fos.in.modules.messaging.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.messaging.entity.ConversationParticipant;

public interface ConversationParticipantRepository extends JpaRepository<ConversationParticipant, Long> {

	List<ConversationParticipant> findAllByConversationId(Long conversationId);

	Optional<ConversationParticipant> findByConversationIdAndUserId(Long conversationId, Long userId);

	boolean existsByConversationIdAndUserId(Long conversationId, Long userId);

	List<ConversationParticipant> findAllByUserId(Long userId);

	@Query("""
			SELECT cp
			FROM ConversationParticipant cp
			JOIN FETCH cp.conversation c
			WHERE cp.user.id = :userId
			ORDER BY c.lastMessageAt DESC, c.createdAt DESC
			""")
	List<ConversationParticipant> findUserConversations(@Param("userId") Long userId);
}
