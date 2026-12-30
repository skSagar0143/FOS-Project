package com.fos.in.modules.admin.projection;

import java.math.BigDecimal;

import com.fos.in.modules.order.enums.PaymentStatus;

public interface AdminPaymentStatusProjection {

	PaymentStatus getPaymentStatus();

	Long getTotalPayments();

	BigDecimal getTotalAmount();
}