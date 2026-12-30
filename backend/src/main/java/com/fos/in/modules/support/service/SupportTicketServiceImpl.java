package com.fos.in.modules.support.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.service.PlatformSettingsService;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.admin.service.AdminAuditLogService;
import com.fos.in.modules.support.dto.SupportTicketCreateRequest;
import com.fos.in.modules.support.dto.SupportTicketResponse;
import com.fos.in.modules.support.dto.SupportTicketUpdateRequest;
import com.fos.in.modules.support.entity.SupportTicket;
import com.fos.in.modules.support.enums.SupportTicketPriority;
import com.fos.in.modules.support.enums.SupportTicketStatus;
import com.fos.in.modules.support.repository.SupportTicketRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class SupportTicketServiceImpl implements SupportTicketService {
	private final SupportTicketRepository supportTicketRepository;
	private final UserRepository userRepository;
	private final PlatformSettingsService platformSettingsService;
	private final AdminAuditLogService adminAuditLogService;

	@Override
	public SupportTicketResponse create(Long requesterId, SupportTicketCreateRequest request) {
		if (!platformSettingsService.isSupportTicketsEnabled()) {
			throw new IllegalStateException("Support ticket submission is temporarily disabled");
		}
		User requester = userRepository.findById(requesterId)
				.orElseThrow(() -> new IllegalArgumentException("User account was not found"));
		SupportTicket ticket = SupportTicket.builder().requester(requester)
				.subject(request.getSubject().trim()).category(request.getCategory().trim())
				.description(request.getDescription().trim()).status(SupportTicketStatus.OPEN)
				.priority(SupportTicketPriority.NORMAL).build();
		return map(supportTicketRepository.save(ticket));
	}

	@Override
	@Transactional(readOnly = true)
	public Page<SupportTicketResponse> getMine(Long requesterId, Pageable pageable) {
		return supportTicketRepository.findByRequesterId(requesterId, pageable).map(this::map);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<SupportTicketResponse> search(String search, SupportTicketStatus status,
			SupportTicketPriority priority, Pageable pageable) {
		return supportTicketRepository.searchAdminTickets(normalize(search), status, priority, pageable).map(this::map);
	}

	@Override
	@Transactional(readOnly = true)
	public SupportTicketResponse getAdminDetails(Long ticketId) {
		return map(findTicket(ticketId));
	}

	@Override
	public SupportTicketResponse update(Long ticketId, Long adminId, SupportTicketUpdateRequest request) {
		SupportTicket ticket = findTicket(ticketId);
		User admin = userRepository.findById(adminId)
				.orElseThrow(() -> new IllegalArgumentException("Admin account was not found"));
		ticket.setStatus(request.getStatus());
		ticket.setPriority(request.getPriority());
		ticket.setAdminResponse(request.getAdminResponse() == null ? null : request.getAdminResponse().trim());
		ticket.setAssignedAdmin(admin);
		if (request.getStatus() == SupportTicketStatus.RESOLVED || request.getStatus() == SupportTicketStatus.CLOSED) {
			if (ticket.getResolvedAt() == null) ticket.setResolvedAt(java.time.LocalDateTime.now());
		} else {
			ticket.setResolvedAt(null);
		}
		SupportTicket saved = supportTicketRepository.save(ticket);
		adminAuditLogService.logForUser(admin, AdminAuditAction.SUPPORT_TICKET_UPDATED,
				AdminAuditTargetType.SUPPORT_TICKET, saved.getId(), "Support ticket updated: " + saved.getTicketNumber());
		return map(saved);
	}

	private SupportTicket findTicket(Long id) {
		return supportTicketRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Support ticket was not found"));
	}

	private String normalize(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}

	private SupportTicketResponse map(SupportTicket ticket) {
		User requester = ticket.getRequester();
		User admin = ticket.getAssignedAdmin();
		return SupportTicketResponse.builder().id(ticket.getId()).ticketNumber(ticket.getTicketNumber())
				.requesterId(requester.getId()).requesterName(requester.getFullName()).requesterEmail(requester.getEmail())
				.subject(ticket.getSubject()).category(ticket.getCategory()).description(ticket.getDescription())
				.adminResponse(ticket.getAdminResponse()).status(ticket.getStatus()).priority(ticket.getPriority())
				.assignedAdminId(admin == null ? null : admin.getId())
				.assignedAdminName(admin == null ? null : admin.getFullName()).createdAt(ticket.getCreatedAt())
				.updatedAt(ticket.getUpdatedAt()).resolvedAt(ticket.getResolvedAt()).build();
	}
}
