package com.fos.in.modules.admin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PlatformSettingsUpdateRequest {
	private boolean customerRegistrationEnabled;
	private boolean supportTicketsEnabled;

	@Email
	@Size(max = 150)
	private String supportContactEmail;

	@Min(1)
	@Max(720)
	private int supportResponseSlaHours;
}
