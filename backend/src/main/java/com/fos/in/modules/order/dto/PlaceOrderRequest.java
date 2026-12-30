
package com.fos.in.modules.order.dto;

import com.fos.in.modules.order.enums.PaymentMethod;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PlaceOrderRequest {

	@NotNull(message = "Delivery address is required")
	private Long addressId;

	@NotNull(message = "Payment method is required")
	private PaymentMethod paymentMethod;

	@Size(max = 500)
	private String customerNote;
	@Size(max = 50)
	private String couponCode;
}
