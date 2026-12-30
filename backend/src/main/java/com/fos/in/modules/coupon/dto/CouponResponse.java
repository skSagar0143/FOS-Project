
package com.fos.in.modules.coupon.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.coupon.enums.CouponDiscountType;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CouponResponse {

	private Long id;
	private String code;
	private String description;
	private CouponDiscountType discountType;
	private BigDecimal discountValue;
	private BigDecimal minimumOrderAmount;
	private BigDecimal maximumDiscountAmount;
	private LocalDateTime startsAt;
	private LocalDateTime endsAt;
	private Integer usageLimit;
	private Integer usagePerCustomer;
	private Integer usageCount;
	private Boolean active;
	private Long kitchenId;
	private LocalDateTime createdAt;
}
