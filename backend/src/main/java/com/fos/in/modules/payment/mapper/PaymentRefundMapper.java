package com.fos.in.modules.payment.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.payment.dto.RefundResponse;
import com.fos.in.modules.payment.entity.PaymentRefund;

@Component
public class PaymentRefundMapper {

	public RefundResponse toResponse(PaymentRefund refund) {

		RefundResponse response = new RefundResponse();

		response.setId(refund.getId());
		response.setPaymentId(refund.getPayment().getId());
		response.setOrderNumber(refund.getPayment().getOrder().getOrderNumber());
		response.setProviderRefundId(refund.getProviderRefundId());
		response.setAmount(refund.getAmount());
		response.setCurrency(refund.getCurrency());
		response.setRefundStatus(refund.getRefundStatus());
		response.setReason(refund.getReason());
		response.setFailureReason(refund.getFailureReason());
		response.setProcessedAt(refund.getProcessedAt());
		response.setCreatedAt(refund.getCreatedAt());

		return response;
	}
}