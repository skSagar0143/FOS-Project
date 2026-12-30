package com.fos.in.modules.report.projection;

import java.math.BigDecimal;

import com.fos.in.modules.order.enums.PaymentMethod;

public interface PaymentMethodProjection {

	PaymentMethod getPaymentMethod();

	Long getTotalOrders();

	BigDecimal getTotalAmount();
}