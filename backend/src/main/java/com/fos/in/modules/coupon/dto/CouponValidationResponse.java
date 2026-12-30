
package com.fos.in.modules.coupon.dto;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CouponValidationResponse {

	private boolean valid;

	private String message;

	private String couponCode;

	private BigDecimal subtotal;

	private BigDecimal discountAmount;

	private BigDecimal payableAmount;
}
