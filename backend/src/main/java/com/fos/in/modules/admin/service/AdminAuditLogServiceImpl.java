package com.fos.in.modules.admin.service;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import com.fos.in.modules.admin.config.AdminAuditProperties;
import com.fos.in.modules.admin.dto.AdminAuditLogResponse;
import com.fos.in.modules.admin.entity.AdminAuditLog;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.admin.repository.AdminAuditLogRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class AdminAuditLogServiceImpl implements AdminAuditLogService {

	private final AdminAuditLogRepository adminAuditLogRepository;
	private final UserRepository userRepository;
	private final AdminAuditProperties adminAuditProperties;

	@Override
	public void log(AdminAuditAction action, AdminAuditTargetType targetType, Long targetId, String description) {
		saveAuditLog(getCurrentActor(), action, targetType, targetId, description);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<AdminAuditLogResponse> getAuditLogs(String search, AdminAuditAction action,
			AdminAuditTargetType targetType, LocalDate startDate, LocalDate endDate, int page, int size) {

		validateDateRange(startDate, endDate);

		if (page < 0) {
			throw new IllegalArgumentException("Page number cannot be negative");
		}

		if (size < 1 || size > 100) {
			throw new IllegalArgumentException("Page size must be between 1 and 100");
		}

		LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;

		LocalDateTime end = endDate != null ? endDate.plusDays(1).atStartOfDay() : null;

		Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));

		Page<AdminAuditLog> auditLogs = adminAuditLogRepository.searchAuditLogs(normalizeSearch(search), action,
				targetType, start, end, pageable);

		return auditLogs.map(this::mapToResponse);
	}

	private User getCurrentActor() {

		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

		if (authentication == null || !authentication.isAuthenticated()
				|| "anonymousUser".equals(authentication.getPrincipal())) {
			return null;
		}

		String email = authentication.getName();

		return userRepository.findByEmail(email).orElse(null);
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

	private String normalizeSearch(String search) {

		if (search == null || search.isBlank()) {
			return null;
		}

		return search.trim();
	}

	private void validateDateRange(LocalDate startDate, LocalDate endDate) {

		if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
			throw new IllegalArgumentException("Start date cannot be after end date");
		}

		if (startDate != null && endDate != null && endDate.isAfter(startDate.plusYears(1))) {
			throw new IllegalArgumentException("Date range cannot exceed one year");
		}
	}

	private AdminAuditLogResponse mapToResponse(AdminAuditLog auditLog) {

		User actor = auditLog.getActor();

		return AdminAuditLogResponse.builder().id(auditLog.getId()).actorId(actor != null ? actor.getId() : null)
				.actorName(actor != null ? actor.getFullName() : null)
				.actorEmail(actor != null ? actor.getEmail() : null).action(auditLog.getAction())
				.targetType(auditLog.getTargetType()).targetId(auditLog.getTargetId())
				.description(auditLog.getDescription()).ipAddress(auditLog.getIpAddress())
				.userAgent(auditLog.getUserAgent()).createdAt(auditLog.getCreatedAt()).build();
	}

	@Override
	public void logForUser(User actor, AdminAuditAction action, AdminAuditTargetType targetType, Long targetId,
			String description) {
		saveAuditLog(actor, action, targetType, targetId, description);
	}

	private void saveAuditLog(User actor, AdminAuditAction action, AdminAuditTargetType targetType, Long targetId,
			String description) {
		try {
			if (!adminAuditProperties.isEnabled()) {
				return;
			}
			HttpServletRequest request = getCurrentRequest();
			AdminAuditLog auditLog = AdminAuditLog.builder().actor(actor).action(action).targetType(targetType)
					.targetId(targetId).description(description).ipAddress(getClientIp(request))
					.userAgent(request != null ? request.getHeader("User-Agent") : null).build();

			adminAuditLogRepository.save(auditLog);

		} catch (Exception exception) {
			log.error("Failed to save admin audit log for action: {}", action, exception);
		}
	}
}