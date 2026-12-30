
package com.fos.in.modules.coupon.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.coupon.entity.CouponUsage;

public interface CouponUsageRepository extends JpaRepository<CouponUsage, Long> {

	long countByCouponId(Long couponId);

	long countByCouponIdAndCustomerId(Long couponId, Long customerId);

	boolean existsByOrderId(Long orderId);

	List<CouponUsage> findAllByCouponId(Long couponId);

	Optional<CouponUsage> findByOrderId(Long orderId);

	long countByCouponIdAndReleasedFalse(Long couponId);

	long countByCouponIdAndCustomerIdAndReleasedFalse(Long couponId, Long customerId);
}
