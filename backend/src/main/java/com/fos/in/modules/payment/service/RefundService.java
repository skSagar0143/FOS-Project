package com.fos.in.modules.payment.service;

import java.util.List;

import com.fos.in.modules.payment.dto.RefundRequest;
import com.fos.in.modules.payment.dto.RefundResponse;

public interface RefundService {

	RefundResponse createRefund(Long paymentId, RefundRequest request, String idempotencyKey);

	List<RefundResponse> getRefundHistory(Long paymentId);
}