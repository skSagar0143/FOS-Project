package com.fos.in.modules.admin.service;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import com.fos.in.modules.admin.dto.AdminSecurityOverviewResponse;
import com.fos.in.modules.admin.dto.SecurityEventResponse;
import com.fos.in.modules.admin.entity.SecurityEvent;
import com.fos.in.modules.admin.enums.SecurityEventType;
import com.fos.in.modules.admin.repository.SecurityEventRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class SecurityEventServiceImpl implements SecurityEventService {

	private static final int FAILURE_THRESHOLD = 5;

	private final SecurityEventRepository securityEventRepository;

	@Override
	public void recordEvent(User user, SecurityEventType eventType, String description) {

		try {
			HttpServletRequest request = getCurrentRequest();

			SecurityEvent event = SecurityEvent.builder().user(user).eventType(eventType).description(description)
					.ipAddress(getClientIp(request)).userAgent(request != null ? request.getHeader("User-Agent") : null)
					.build();

			securityEventRepository.save(event);

		} catch (Exception exception) {
			log.error("Failed to record security event: {}", eventType, exception);
		}
	}

	@Override
	public void recordAdminLoginFailure(User user) {

		if (user == null || user.getRole() != UserRole.SUPER_ADMIN) {
			return;
		}

		recordEvent(user, SecurityEventType.REPEATED_ADMIN_LOGIN_FAILURE, "Failed Super Admin login attempt");

		LocalDateTime windowStart = LocalDateTime.now().minusMinutes(15);

		long failures = securityEventRepository.countByUserIdAndEventTypeAndCreatedAtGreaterThanEqual(user.getId(),
				SecurityEventType.REPEATED_ADMIN_LOGIN_FAILURE, windowStart);

		if (failures >= FAILURE_THRESHOLD) {

			recordEvent(user, SecurityEventType.SUSPICIOUS_ADMIN_ACTIVITY,
					"Five or more failed Super Admin login attempts within 15 minutes");
		}
	}

	private HttpServletRequest getCurrentRequest() {

		RequestAttributes attributes = RequestContextHolder.getRequestAttributes();

		if (attributes instanceof ServletRequestAttributes servletAttributes) {
			return servletAttributes.getRequest();
		}

		return null;
	}

	private String getClientIp(HttpServletRequest request) {

		if (request == null) {
			return null;
		}

		String forwardedFor = request.getHeader("X-Forwarded-For");

		if (forwardedFor != null && !forwardedFor.isBlank()) {
			return forwardedFor.split(",")[0].trim();
		}

		return request.getRemoteAddr();
	}

	@Override
	@Transactional(readOnly = true)
	public Page<SecurityEventResponse> getSecurityEvents(SecurityEventType eventType, LocalDate startDate,
			LocalDate endDate, int page, int size) {

		if (page < 0) {
			throw new IllegalArgumentException("Page cannot be negative");
		}

		if (size < 1 || size > 100) {
			throw new IllegalArgumentException("Page size must be between 1 and 100");
		}

		if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
			throw new IllegalArgumentException("Start date cannot be after end date");
		}

		if (startDate != null && endDate != null && endDate.isAfter(startDate.plusYears(1))) {
			throw new IllegalArgumentException("Date range cannot exceed one year");
		}

		LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;

		LocalDateTime end = endDate != null ? endDate.plusDays(1).atStartOfDay() : null;

		Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));

		return securityEventRepository.searchSecurityEvents(eventType, start, end, pageable).map(this::mapToResponse);
	}

	private SecurityEventResponse mapToResponse(SecurityEvent event) {

		User user = event.getUser();

		return SecurityEventResponse.builder().id(event.getId()).userId(user != null ? user.getId() : null)
				.userName(user != null ? user.getFullName() : null).userEmail(user != null ? user.getEmail() : null)
				.eventType(event.getEventType()).description(event.getDescription()).ipAddress(event.getIpAddress())
				.userAgent(event.getUserAgent()).createdAt(event.getCreatedAt()).build();
	}

	@Override
	@Transactional(readOnly = true)
	public AdminSecurityOverviewResponse getSecurityOverview() {

		LocalDateTime todayStart = LocalDate.now().atStartOfDay();

		long failedLogins = securityEventRepository.countByEventTypeAndCreatedAtGreaterThanEqual(
				SecurityEventType.REPEATED_ADMIN_LOGIN_FAILURE, todayStart);

		long suspiciousEvents = securityEventRepository
				.countByEventTypeAndCreatedAtGreaterThanEqual(SecurityEventType.SUSPICIOUS_ADMIN_ACTIVITY, todayStart);

		long lockedEvents = securityEventRepository
				.countByEventTypeAndCreatedAtGreaterThanEqual(SecurityEventType.ADMIN_ACCOUNT_LOCKED, todayStart);

		long totalEvents = securityEventRepository.countByCreatedAtGreaterThanEqual(todayStart);

		return AdminSecurityOverviewResponse.builder().failedAdminLoginAttempts(failedLogins)
				.suspiciousActivityEvents(suspiciousEvents).adminAccountLockedEvents(lockedEvents)
				.totalSecurityEvents(totalEvents).build();
	}
}