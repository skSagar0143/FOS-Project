
package com.fos.in.modules.coupon.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.modules.coupon.dto.ApplyCouponRequest;
import com.fos.in.modules.coupon.dto.CouponRequest;
import com.fos.in.modules.coupon.dto.CouponResponse;
import com.fos.in.modules.coupon.dto.CouponValidationResponse;
import com.fos.in.modules.coupon.entity.Coupon;
import com.fos.in.modules.coupon.enums.CouponDiscountType;
import com.fos.in.modules.coupon.repository.CouponRepository;
import com.fos.in.modules.coupon.repository.CouponUsageRepository;
import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CouponServiceImpl implements CouponService {

	private final CouponRepository couponRepository;
	private final CouponUsageRepository couponUsageRepository;
	private final KitchenRepository kitchenRepository;
	private final UserRepository userRepository;

	@Override
	public CouponResponse createCoupon(CouponRequest request, Long userId) {

		User user = getUser(userId);

		validateCouponRequest(request);

		String code = normalizeCode(request.getCode());

		if (couponRepository.existsByCodeIgnoreCase(code)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Coupon code already exists");
		}

		Coupon coupon = new Coupon();

		buildCoupon(coupon, request);
		coupon.setCode(code);
		coupon.setUsageCount(0);
		coupon.setActive(true);

		if (user.getRole() == UserRole.KITCHEN_OWNER) {

			List<Kitchen> kitchens = kitchenRepository.findAllByOwnerId(userId);

			if (kitchens.isEmpty()) {
				throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Kitchen not found");
			}

			// Current implementation associates the coupon
			// with the owner's first kitchen.
			coupon.setKitchen(kitchens.get(0));

		} else if (user.getRole() != UserRole.SUPER_ADMIN) {

			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot create coupons");
		}

		Coupon savedCoupon = couponRepository.save(coupon);

		log.info("Coupon {} created by user {}", savedCoupon.getCode(), userId);

		return toResponse(savedCoupon);
	}

	@Override
	public CouponResponse updateCoupon(Long couponId, CouponRequest request, Long userId) {

		User user = getUser(userId);

		validateCouponRequest(request);

		Coupon coupon = findManageableCoupon(couponId, user);

		String code = normalizeCode(request.getCode());

		couponRepository.findByCodeIgnoreCase(code).filter(existing -> !existing.getId().equals(couponId))
				.ifPresent(existing -> {
					throw new ResponseStatusException(HttpStatus.CONFLICT, "Coupon code already exists");
				});

		buildCoupon(coupon, request);
		coupon.setCode(code);

		Coupon updatedCoupon = couponRepository.save(coupon);

		log.info("Coupon {} updated by user {}", code, userId);

		return toResponse(updatedCoupon);
	}

	@Override
	public void deactivateCoupon(Long couponId, Long userId) {

		User user = getUser(userId);

		Coupon coupon = findManageableCoupon(couponId, user);

		coupon.setActive(false);

		couponRepository.save(coupon);

		log.info("Coupon {} deactivated by user {}", coupon.getCode(), userId);
	}

	@Override
	@Transactional(readOnly = true)
	public List<CouponResponse> getMyCoupons(Long userId) {

		User user = getUser(userId);

		List<Coupon> coupons;

		if (user.getRole() == UserRole.SUPER_ADMIN) {

			coupons = couponRepository.findAll();

		} else if (user.getRole() == UserRole.KITCHEN_OWNER) {

			List<Kitchen> kitchens = kitchenRepository.findAllByOwnerId(userId);

			if (kitchens.isEmpty()) {
				return List.of();
			}

			coupons = couponRepository.findAllByKitchenIdOrderByCreatedAtDesc(kitchens.get(0).getId());

		} else {

			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to view coupons");
		}

		return coupons.stream().map(this::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public CouponValidationResponse validateCoupon(ApplyCouponRequest request, Long customerId, BigDecimal subtotal,
			Long kitchenId) {

		BigDecimal safeSubtotal = subtotal != null ? subtotal : BigDecimal.ZERO;

		try {

			if (subtotal == null || subtotal.compareTo(BigDecimal.ZERO) <= 0) {
				throw new IllegalArgumentException("Invalid order subtotal");
			}

			if (kitchenId == null) {
				throw new IllegalArgumentException("Kitchen is required");
			}

			if (request == null) {
				throw new IllegalArgumentException("Coupon request is required");
			}

			User customer = getUser(customerId);

			if (customer.getRole() != UserRole.CUSTOMER) {
				throw new IllegalArgumentException("Only customers can use coupons");
			}

			String code = normalizeCode(request.getCode());

			Coupon coupon = couponRepository.findByCodeIgnoreCase(code)
					.orElseThrow(() -> new IllegalArgumentException("Invalid coupon code"));

			validateCouponEligibility(coupon, customerId, subtotal, kitchenId);

			BigDecimal discount = calculateDiscountAmount(coupon, subtotal);

			BigDecimal payable = subtotal.subtract(discount);

			return CouponValidationResponse.builder().valid(true).message("Coupon applied successfully")
					.couponCode(coupon.getCode()).subtotal(subtotal).discountAmount(discount).payableAmount(payable)
					.build();

		} catch (IllegalArgumentException exception) {

			return CouponValidationResponse.builder().valid(false).message(exception.getMessage())
					.subtotal(safeSubtotal).discountAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
					.payableAmount(safeSubtotal).build();
		}
	}

	@Override
	@Transactional(readOnly = true)
	public BigDecimal calculateDiscount(String couponCode, Long customerId, BigDecimal subtotal, Long kitchenId) {

		ApplyCouponRequest request = new ApplyCouponRequest();
		request.setCode(couponCode);

		CouponValidationResponse response = validateCoupon(request, customerId, subtotal, kitchenId);

		if (!response.isValid()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, response.getMessage());
		}

		return response.getDiscountAmount();
	}

	private void validateCouponEligibility(Coupon coupon, Long customerId, BigDecimal subtotal, Long kitchenId) {

		LocalDateTime now = LocalDateTime.now();

		if (!Boolean.TRUE.equals(coupon.getActive())) {
			throw new IllegalArgumentException("This coupon is inactive");
		}

		if (coupon.getStartsAt() == null || coupon.getEndsAt() == null) {
			throw new IllegalArgumentException("Coupon validity dates are missing");
		}

		if (now.isBefore(coupon.getStartsAt())) {
			throw new IllegalArgumentException("This coupon is not active yet");
		}

		if (now.isAfter(coupon.getEndsAt())) {
			throw new IllegalArgumentException("This coupon has expired");
		}

		if (coupon.getKitchen() != null && !coupon.getKitchen().getId().equals(kitchenId)) {
			throw new IllegalArgumentException("This coupon is not valid for this kitchen");
		}

		if (coupon.getMinimumOrderAmount() == null || subtotal.compareTo(coupon.getMinimumOrderAmount()) < 0) {
			throw new IllegalArgumentException(
					"Minimum order amount for this coupon is " + coupon.getMinimumOrderAmount());
		}

		long totalUsage = couponUsageRepository.countByCouponIdAndReleasedFalse(coupon.getId());

		if (coupon.getUsageLimit() != null && totalUsage >= coupon.getUsageLimit()) {
			throw new IllegalArgumentException("Coupon usage limit reached");
		}

		long customerUsage = couponUsageRepository.countByCouponIdAndCustomerIdAndReleasedFalse(coupon.getId(),
				customerId);

		if (coupon.getUsagePerCustomer() != null && customerUsage >= coupon.getUsagePerCustomer()) {
			throw new IllegalArgumentException("You have already used this coupon");
		}
	}

	private BigDecimal calculateDiscountAmount(Coupon coupon, BigDecimal subtotal) {

		BigDecimal discount;

		if (coupon.getDiscountType() == CouponDiscountType.PERCENTAGE) {

			discount = subtotal.multiply(coupon.getDiscountValue()).divide(BigDecimal.valueOf(100), 2,
					RoundingMode.HALF_UP);

			if (coupon.getMaximumDiscountAmount() != null) {
				discount = discount.min(coupon.getMaximumDiscountAmount());
			}

		} else {

			discount = coupon.getDiscountValue();
		}

		return discount.min(subtotal).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
	}

	private void validateCouponRequest(CouponRequest request) {

		if (request == null) {
			throw new IllegalArgumentException("Coupon request is required");
		}

		if (request.getCode() == null || request.getCode().isBlank()) {
			throw new IllegalArgumentException("Coupon code is required");
		}

		if (request.getDiscountType() == null) {
			throw new IllegalArgumentException("Discount type is required");
		}

		if (request.getDiscountValue() == null || request.getDiscountValue().compareTo(BigDecimal.ZERO) <= 0) {
			throw new IllegalArgumentException("Discount value must be greater than zero");
		}

		if (request.getMinimumOrderAmount() == null || request.getMinimumOrderAmount().compareTo(BigDecimal.ZERO) < 0) {
			throw new IllegalArgumentException("Invalid minimum order amount");
		}

		if (request.getStartsAt() == null || request.getEndsAt() == null
				|| !request.getEndsAt().isAfter(request.getStartsAt())) {
			throw new IllegalArgumentException("Coupon end time must be after start time");
		}

		if (request.getDiscountType() == CouponDiscountType.PERCENTAGE
				&& request.getDiscountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
			throw new IllegalArgumentException("Percentage discount cannot exceed 100");
		}

		if (request.getMaximumDiscountAmount() != null) {

			if (request.getMaximumDiscountAmount().compareTo(BigDecimal.ZERO) <= 0) {
				throw new IllegalArgumentException("Maximum discount amount must be greater than zero");
			}

			if (request.getDiscountType() != CouponDiscountType.PERCENTAGE) {
				throw new IllegalArgumentException("Maximum discount amount is only applicable to percentage coupons");
			}
		}

		if (request.getUsageLimit() != null && request.getUsageLimit() <= 0) {
			throw new IllegalArgumentException("Usage limit must be greater than zero");
		}

		if (request.getUsagePerCustomer() == null || request.getUsagePerCustomer() <= 0) {
			throw new IllegalArgumentException("Usage per customer must be greater than zero");
		}
	}

	private void buildCoupon(Coupon coupon, CouponRequest request) {

		coupon.setDescription(request.getDescription());
		coupon.setDiscountType(request.getDiscountType());
		coupon.setDiscountValue(request.getDiscountValue());
		coupon.setMinimumOrderAmount(request.getMinimumOrderAmount());
		coupon.setMaximumDiscountAmount(request.getMaximumDiscountAmount());
		coupon.setStartsAt(request.getStartsAt());
		coupon.setEndsAt(request.getEndsAt());
		coupon.setUsageLimit(request.getUsageLimit());
		coupon.setUsagePerCustomer(request.getUsagePerCustomer());
	}

	private Coupon findManageableCoupon(Long couponId, User user) {

		Coupon coupon = couponRepository.findById(couponId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Coupon not found"));

		if (user.getRole() == UserRole.SUPER_ADMIN) {
			return coupon;
		}

		if (user.getRole() != UserRole.KITCHEN_OWNER || coupon.getKitchen() == null
				|| coupon.getKitchen().getOwner() == null
				|| !coupon.getKitchen().getOwner().getId().equals(user.getId())) {

			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to manage this coupon");
		}

		return coupon;
	}

	private User getUser(Long userId) {

		return userRepository.findById(userId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
	}

	private String normalizeCode(String code) {

		if (code == null || code.isBlank()) {
			throw new IllegalArgumentException("Coupon code is required");
		}

		return code.trim().toUpperCase(Locale.ROOT);
	}

	private CouponResponse toResponse(Coupon coupon) {

		return CouponResponse.builder().id(coupon.getId()).code(coupon.getCode()).description(coupon.getDescription())
				.discountType(coupon.getDiscountType()).discountValue(coupon.getDiscountValue())
				.minimumOrderAmount(coupon.getMinimumOrderAmount())
				.maximumDiscountAmount(coupon.getMaximumDiscountAmount()).startsAt(coupon.getStartsAt())
				.endsAt(coupon.getEndsAt()).usageLimit(coupon.getUsageLimit())
				.usagePerCustomer(coupon.getUsagePerCustomer())
				.usageCount(Math.toIntExact(couponUsageRepository.countByCouponId(coupon.getId())))
				.active(coupon.getActive()).kitchenId(coupon.getKitchen() != null ? coupon.getKitchen().getId() : null)
				.createdAt(coupon.getCreatedAt()).build();
	}
}
