package com.fos.in.modules.admin.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@ConfigurationProperties(prefix = "app.audit")
public class AdminAuditProperties {

	private int retentionDays = 365;

	private boolean enabled = true;

}