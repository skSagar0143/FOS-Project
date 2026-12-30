package com.fos.in.modules.payment.service;

import java.util.List;

import com.fos.in.modules.payment.dto.PaymentAttemptResponse;

public interface PaymentAttemptService {

	List<PaymentAttemptResponse> getPaymentAttempts(Long customerId, Long paymentId);
}