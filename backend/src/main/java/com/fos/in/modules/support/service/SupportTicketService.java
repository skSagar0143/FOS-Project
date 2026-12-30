package com.fos.in.modules.support.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.fos.in.modules.support.dto.SupportTicketCreateRequest;
import com.fos.in.modules.support.dto.SupportTicketResponse;
import com.fos.in.modules.support.dto.SupportTicketUpdateRequest;
import com.fos.in.modules.support.enums.SupportTicketPriority;
import com.fos.in.modules.support.enums.SupportTicketStatus;

public interface SupportTicketService {
	SupportTicketResponse create(Long requesterId, SupportTicketCreateRequest request);
	Page<SupportTicketResponse> getMine(Long requesterId, Pageable pageable);
	Page<SupportTicketResponse> search(String search, SupportTicketStatus status, SupportTicketPriority priority, Pageable pageable);
	SupportTicketResponse getAdminDetails(Long ticketId);
	SupportTicketResponse update(Long ticketId, Long adminId, SupportTicketUpdateRequest request);
}
