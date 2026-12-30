package com.fos.in.modules.admin.service;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.fos.in.modules.admin.dto.AdminRefundResponse;
import com.fos.in.modules.payment.enums.RefundStatus;

public interface AdminRefundService {

	Page<AdminRefundResponse> searchRefunds(String search, RefundStatus refundStatus, LocalDateTime startDate,
			LocalDateTime endDate, Pageable pageable);

	AdminRefundResponse getRefundDetails(Long refundId);
}