
package com.fos.in.modules.payment.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PaymentVerificationRequest {

	@NotBlank
	private String razorpayOrderId;

	@NotBlank
	private String razorpayPaymentId;

	@NotBlank
	private String razorpaySignature;
}
