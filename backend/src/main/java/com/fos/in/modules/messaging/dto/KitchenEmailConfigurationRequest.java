
package com.fos.in.modules.messaging.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class KitchenEmailConfigurationRequest {

	@NotBlank
	@Size(max = 255)
	private String smtpHost;

	@NotNull
	@Min(1)
	@Max(65535)
	private Integer smtpPort;

	@NotBlank
	@Size(max = 255)
	private String smtpUsername;

	@Size(max = 500)
	private String smtpPassword;

	@NotBlank
	@Email
	@Size(max = 255)
	private String fromEmail;

	@NotBlank
	@Size(max = 150)
	private String fromName;

	@NotNull
	private Boolean startTls;

	@NotNull
	private Boolean enabled;
}
