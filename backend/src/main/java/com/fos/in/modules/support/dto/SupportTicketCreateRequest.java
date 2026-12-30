package com.fos.in.modules.support.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SupportTicketCreateRequest {
	@NotBlank
	@Size(max = 160)
	private String subject;

	@NotBlank
	@Size(max = 40)
	private String category;

	@NotBlank
	@Size(max = 4000)
	private String description;
}
