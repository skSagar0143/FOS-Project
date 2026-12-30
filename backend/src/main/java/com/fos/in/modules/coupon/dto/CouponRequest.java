
package com.fos.in.modules.coupon.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.coupon.enums.CouponDiscountType;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CouponRequest {

	@NotBlank
	@Size(max = 50)
	private String code;

	@Size(max = 500)
	private String description;

	@NotNull
	private CouponDiscountType discountType;

	@NotNull
	@DecimalMin("0.01")
	private BigDecimal discountValue;

	@NotNull
	@DecimalMin("0.00")
	private BigDecimal minimumOrderAmount;

	@DecimalMin("0.01")
	private BigDecimal maximumDiscountAmount;

	@NotNull
	private LocalDateTime startsAt;

	@NotNull
	private LocalDateTime endsAt;

	@Positive
	private Integer usageLimit;

	@NotNull
	@Positive
	private Integer usagePerCustomer;
}
