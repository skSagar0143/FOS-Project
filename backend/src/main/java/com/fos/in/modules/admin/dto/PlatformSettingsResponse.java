package com.fos.in.modules.admin.dto;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PlatformSettingsResponse {
	private boolean customerRegistrationEnabled;
	private boolean supportTicketsEnabled;
	private String supportContactEmail;
	private int supportResponseSlaHours;
	private Long updatedById;
	private String updatedByName;
	private LocalDateTime updatedAt;
}
