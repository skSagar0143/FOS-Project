
package com.fos.in.modules.payment.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.payment.dto.PaymentResponse;
import com.fos.in.modules.payment.entity.Payment;

@Component
public class PaymentMapper {

	public PaymentResponse toResponse(Payment payment) {

		return PaymentResponse.builder().id(payment.getId()).orderId(payment.getOrder().getId())
				.orderNumber(payment.getOrder().getOrderNumber()).paymentMethod(payment.getPaymentMethod())
				.paymentStatus(payment.getPaymentStatus()).amount(payment.getAmount()).currency(payment.getCurrency())
				.paymentProvider(payment.getPaymentProvider()).providerOrderId(payment.getProviderOrderId())
				.providerPaymentId(payment.getProviderPaymentId()).failureReason(payment.getFailureReason())
				.paidAt(payment.getPaidAt()).failedAt(payment.getFailedAt()).createdAt(payment.getCreatedAt())
				.updatedAt(payment.getUpdatedAt()).build();
	}
}
