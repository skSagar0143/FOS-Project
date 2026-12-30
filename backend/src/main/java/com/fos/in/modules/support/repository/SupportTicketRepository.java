package com.fos.in.modules.support.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.support.entity.SupportTicket;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {

	Page<SupportTicket> findByRequesterId(Long requesterId, Pageable pageable);

	@Query("""
			SELECT t FROM SupportTicket t
			JOIN t.requester u
			WHERE (:search IS NULL
				OR LOWER(t.ticketNumber) LIKE LOWER(CONCAT('%', :search, '%'))
				OR LOWER(t.subject) LIKE LOWER(CONCAT('%', :search, '%'))
				OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
				OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
			AND (:status IS NULL OR t.status = :status)
			AND (:priority IS NULL OR t.priority = :priority)
			""")
	Page<SupportTicket> searchAdminTickets(@Param("search") String search,
			@Param("status") com.fos.in.modules.support.enums.SupportTicketStatus status,
			@Param("priority") com.fos.in.modules.support.enums.SupportTicketPriority priority, Pageable pageable);
}
