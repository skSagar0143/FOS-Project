package com.fos.in.modules.messaging.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class KitchenEmailConfigurationResponse {

	private Long kitchenId;
	private String smtpHost;
	private Integer smtpPort;
	private String smtpUsername;
	private String fromEmail;
	private String fromName;
	private Boolean startTls;
	private Boolean enabled;
	private Boolean passwordConfigured;
}