
package com.fos.in.modules.payment.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.order.enums.PaymentStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PaymentVerificationResponse {

	private Long paymentId;

	private Long orderId;

	private String orderNumber;

	private PaymentStatus paymentStatus;

	private String razorpayPaymentId;

	private LocalDateTime paidAt;

	private String message;
}
