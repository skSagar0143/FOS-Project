
package com.fos.in.modules.user.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "app.security.auth")
public class AuthProperties {

	private int maxFailedAttempts = 5;

	private int lockDurationMinutes = 15;

	private int refreshTokenExpiryDays = 7;

	private int accessTokenExpirySeconds = 900;
}
