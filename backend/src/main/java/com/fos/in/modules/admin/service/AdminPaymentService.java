package com.fos.in.modules.admin.service;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.fos.in.modules.admin.dto.AdminPaymentDetailResponse;
import com.fos.in.modules.admin.dto.AdminPaymentResponse;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

public interface AdminPaymentService {

	Page<AdminPaymentResponse> searchPayments(String search, PaymentStatus paymentStatus, PaymentMethod paymentMethod,
			LocalDateTime startDate, LocalDateTime endDate, Pageable pageable);

	AdminPaymentDetailResponse getPaymentDetails(Long paymentId);
}