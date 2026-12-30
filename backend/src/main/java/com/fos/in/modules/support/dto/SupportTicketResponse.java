package com.fos.in.modules.support.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.support.enums.SupportTicketPriority;
import com.fos.in.modules.support.enums.SupportTicketStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class SupportTicketResponse {
	private Long id;
	private String ticketNumber;
	private Long requesterId;
	private String requesterName;
	private String requesterEmail;
	private String subject;
	private String category;
	private String description;
	private String adminResponse;
	private SupportTicketStatus status;
	private SupportTicketPriority priority;
	private Long assignedAdminId;
	private String assignedAdminName;
	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;
	private LocalDateTime resolvedAt;
}
