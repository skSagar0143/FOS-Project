
package com.fos.in.modules.payment.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.dto.PaymentAttemptResponse;
import com.fos.in.modules.payment.entity.Payment;
import com.fos.in.modules.payment.entity.PaymentAttempt;

@Component
public class PaymentAttemptMapper {

	public PaymentAttempt createAttempt(Payment payment, String providerPaymentId) {

		PaymentAttempt attempt = new PaymentAttempt();

		attempt.setPayment(payment);
		attempt.setProviderPaymentId(providerPaymentId);
		attempt.setPaymentStatus(PaymentStatus.PENDING);
		attempt.setAmount(payment.getAmount());
		attempt.setCurrency(payment.getCurrency());

		return attempt;
	}

	public PaymentAttemptResponse toResponse(PaymentAttempt attempt) {

		PaymentAttemptResponse response = new PaymentAttemptResponse();

		response.setId(attempt.getId());
		response.setPaymentId(attempt.getPayment().getId());
		response.setProviderPaymentId(attempt.getProviderPaymentId());
		response.setPaymentStatus(attempt.getPaymentStatus());
		response.setAmount(attempt.getAmount());
		response.setCurrency(attempt.getCurrency());
		response.setFailureReason(attempt.getFailureReason());
		response.setAttemptedAt(attempt.getAttemptedAt());
		response.setCompletedAt(attempt.getCompletedAt());
		response.setCreatedAt(attempt.getCreatedAt());

		return response;
	}
}
