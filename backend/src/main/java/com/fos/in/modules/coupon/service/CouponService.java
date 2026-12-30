
package com.fos.in.modules.coupon.service;

import java.math.BigDecimal;
import java.util.List;

import com.fos.in.modules.coupon.dto.ApplyCouponRequest;
import com.fos.in.modules.coupon.dto.CouponRequest;
import com.fos.in.modules.coupon.dto.CouponResponse;
import com.fos.in.modules.coupon.dto.CouponValidationResponse;

public interface CouponService {

	CouponResponse createCoupon(CouponRequest request, Long userId);

	CouponResponse updateCoupon(Long couponId, CouponRequest request, Long userId);

	void deactivateCoupon(Long couponId, Long userId);

	List<CouponResponse> getMyCoupons(Long userId);

	CouponValidationResponse validateCoupon(ApplyCouponRequest request, Long customerId, BigDecimal subtotal,
			Long kitchenId);

	BigDecimal calculateDiscount(String couponCode, Long customerId, BigDecimal subtotal, Long kitchenId);
}
