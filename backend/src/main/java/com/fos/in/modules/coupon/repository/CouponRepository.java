
package com.fos.in.modules.coupon.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.coupon.entity.Coupon;

import jakarta.persistence.LockModeType;

public interface CouponRepository extends JpaRepository<Coupon, Long> {

	Optional<Coupon> findByCodeIgnoreCase(String code);

	boolean existsByCodeIgnoreCase(String code);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT c FROM Coupon c WHERE UPPER(c.code) = UPPER(:code)")
	Optional<Coupon> findByCodeIgnoreCaseForUpdate(@Param("code") String code);

	List<Coupon> findAllByActiveTrueOrderByCreatedAtDesc();

	Optional<Coupon> findByIdAndKitchenId(Long id, Long kitchenId);

	List<Coupon> findAllByKitchenIdOrderByCreatedAtDesc(Long kitchenId);

	List<Coupon> findAllByKitchenIsNullOrderByCreatedAtDesc();
}
