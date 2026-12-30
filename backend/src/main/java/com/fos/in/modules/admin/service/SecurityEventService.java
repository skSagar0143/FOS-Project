package com.fos.in.modules.admin.service;

import java.time.LocalDate;

import org.springframework.data.domain.Page;

import com.fos.in.modules.admin.dto.AdminSecurityOverviewResponse;
import com.fos.in.modules.admin.dto.SecurityEventResponse;
import com.fos.in.modules.admin.enums.SecurityEventType;
import com.fos.in.modules.user.entity.User;

public interface SecurityEventService {

	void recordEvent(User user, SecurityEventType eventType, String description);

	void recordAdminLoginFailure(User user);

	Page<SecurityEventResponse> getSecurityEvents(SecurityEventType eventType, LocalDate startDate, LocalDate endDate,
			int page, int size);

	AdminSecurityOverviewResponse getSecurityOverview();
}