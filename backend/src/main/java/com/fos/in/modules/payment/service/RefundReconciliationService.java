package com.fos.in.modules.payment.service;

import com.fos.in.modules.payment.dto.RefundReconciliationResponse;

public interface RefundReconciliationService {

	RefundReconciliationResponse reconcileRefunds(Long paymentId);
}
