package com.fos.in.modules.support.dto;

import com.fos.in.modules.support.enums.SupportTicketPriority;
import com.fos.in.modules.support.enums.SupportTicketStatus;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SupportTicketUpdateRequest {
	@NotNull
	private SupportTicketStatus status;

	@NotNull
	private SupportTicketPriority priority;

	@Size(max = 4000)
	private String adminResponse;
}
