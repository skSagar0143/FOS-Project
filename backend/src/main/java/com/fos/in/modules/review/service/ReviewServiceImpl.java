package com.fos.in.modules.review.service;

import java.math.BigDecimal;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.menu.entity.FoodItem;
import com.fos.in.modules.menu.repository.FoodItemRepository;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.order.repository.OrderItemRepository;
import com.fos.in.modules.review.dto.CreateFoodItemReviewRequest;
import com.fos.in.modules.review.dto.CreateKitchenReviewRequest;
import com.fos.in.modules.review.dto.RatingSummaryResponse;
import com.fos.in.modules.review.dto.ReviewResponse;
import com.fos.in.modules.review.entity.FoodItemReview;
import com.fos.in.modules.review.entity.KitchenReview;
import com.fos.in.modules.review.projection.RatingSummaryProjection;
import com.fos.in.modules.review.repository.FoodItemReviewRepository;
import com.fos.in.modules.review.repository.KitchenReviewRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ReviewServiceImpl implements ReviewService {

	private final KitchenReviewRepository kitchenReviewRepository;
	private final FoodItemReviewRepository foodItemReviewRepository;
	private final CustomerOrderRepository orderRepository;
	private final OrderItemRepository orderItemRepository;
	private final FoodItemRepository foodItemRepository;

	@Override
	public ReviewResponse createKitchenReview(Long customerId, CreateKitchenReviewRequest request) {

		CustomerOrder order = getDeliveredCustomerOrder(request.getOrderId(), customerId);

		if (kitchenReviewRepository.existsByOrderId(order.getId())) {
			throw new IllegalStateException("You have already reviewed this order's kitchen");
		}

		KitchenReview review = KitchenReview.builder().kitchen(order.getKitchen()).customer(order.getCustomer())
				.order(order).rating(request.getRating()).comment(request.getComment()).active(true).build();

		KitchenReview savedReview;

		try {
			savedReview = kitchenReviewRepository.saveAndFlush(review);
		} catch (DataIntegrityViolationException exception) {
			throw new IllegalStateException("You have already reviewed this order's kitchen");
		}

		log.info("Kitchen review created for order {} by customer {}", order.getOrderNumber(), customerId);

		return toKitchenReviewResponse(savedReview);
	}

	@Override
	public ReviewResponse createFoodItemReview(Long customerId, CreateFoodItemReviewRequest request) {

		CustomerOrder order = getDeliveredCustomerOrder(request.getOrderId(), customerId);

		FoodItem foodItem = foodItemRepository.findById(request.getFoodItemId())
				.orElseThrow(() -> new IllegalArgumentException("Food item not found"));

		if (!orderItemRepository.existsByOrderIdAndFoodItemId(order.getId(), foodItem.getId())) {
			throw new IllegalArgumentException("This food item was not part of your order");
		}

		if (foodItemReviewRepository.existsByOrderIdAndFoodItemId(order.getId(), foodItem.getId())) {
			throw new IllegalStateException("You have already reviewed this food item for this order");
		}

		FoodItemReview review = FoodItemReview.builder().foodItem(foodItem).customer(order.getCustomer()).order(order)
				.rating(request.getRating()).comment(request.getComment()).active(true).build();

		FoodItemReview savedReview;

		try {
			savedReview = foodItemReviewRepository.saveAndFlush(review);
		} catch (DataIntegrityViolationException exception) {
			throw new IllegalStateException("You have already reviewed this food item for this order");
		}

		log.info("Food item review created for item {} by customer {}", foodItem.getId(), customerId);

		return toFoodItemReviewResponse(savedReview);
	}

	@Override
	public ReviewResponse updateKitchenReview(Long customerId, Long reviewId, Integer rating, String comment) {

		validateRating(rating);

		KitchenReview review = kitchenReviewRepository.findByIdAndCustomerId(reviewId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen review not found"));

		if (!Boolean.TRUE.equals(review.getActive())) {
			throw new IllegalStateException("This review is no longer active");
		}

		review.setRating(rating);
		review.setComment(comment);

		return toKitchenReviewResponse(kitchenReviewRepository.save(review));
	}

	@Override
	public ReviewResponse updateFoodItemReview(Long customerId, Long reviewId, Integer rating, String comment) {

		validateRating(rating);

		FoodItemReview review = foodItemReviewRepository.findByIdAndCustomerId(reviewId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Food item review not found"));

		if (!Boolean.TRUE.equals(review.getActive())) {
			throw new IllegalStateException("This review is no longer active");
		}

		review.setRating(rating);
		review.setComment(comment);

		return toFoodItemReviewResponse(foodItemReviewRepository.save(review));
	}

	@Override
	public void deleteKitchenReview(Long customerId, Long reviewId) {

		KitchenReview review = kitchenReviewRepository.findByIdAndCustomerId(reviewId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen review not found"));

		if (!Boolean.TRUE.equals(review.getActive())) {
			throw new IllegalStateException("Review is already deleted");
		}

		review.setActive(false);
		kitchenReviewRepository.save(review);

		log.info("Kitchen review {} deactivated by customer {}", reviewId, customerId);
	}

	@Override
	public void deleteFoodItemReview(Long customerId, Long reviewId) {

		FoodItemReview review = foodItemReviewRepository.findByIdAndCustomerId(reviewId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Food item review not found"));

		if (!Boolean.TRUE.equals(review.getActive())) {
			throw new IllegalStateException("Review is already deleted");
		}

		review.setActive(false);
		foodItemReviewRepository.save(review);

		log.info("Food item review {} deactivated by customer {}", reviewId, customerId);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<ReviewResponse> getKitchenReviews(Long kitchenId, Pageable pageable) {

		return kitchenReviewRepository.findAllByKitchenIdAndActiveTrueAndVisibleTrue(kitchenId, pageable)
				.map(this::toKitchenReviewResponse);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<ReviewResponse> getFoodItemReviews(Long foodItemId, Pageable pageable) {

		return foodItemReviewRepository.findAllByFoodItemIdAndActiveTrueAndVisibleTrue(foodItemId, pageable)
				.map(this::toFoodItemReviewResponse);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<ReviewResponse> getMyReviews(Long customerId, Pageable pageable) {

		Pageable pageRequest = org.springframework.data.domain.PageRequest.of(pageable.getPageNumber(),
				pageable.getPageSize());

		return kitchenReviewRepository.findAllCustomerReviews(customerId, pageRequest)
				.map(review -> ReviewResponse.builder().id(review.getId()).orderId(review.getOrderId())
						.customerId(review.getCustomerId()).customerName(review.getCustomerName())
						.kitchenId(review.getKitchenId()).kitchenName(review.getKitchenName())
						.foodItemId(review.getFoodItemId()).foodItemName(review.getFoodItemName())
						.rating(review.getRating()).comment(review.getComment()).createdAt(review.getCreatedAt())
						.updatedAt(review.getUpdatedAt()).build());
	}

	@Override
	@Transactional(readOnly = true)
	public RatingSummaryResponse getKitchenRatingSummary(Long kitchenId) {

		RatingSummaryProjection summary = kitchenReviewRepository.getRatingSummary(kitchenId);

		return buildRatingSummary(summary);
	}

	@Override
	@Transactional(readOnly = true)
	public RatingSummaryResponse getFoodItemRatingSummary(Long foodItemId) {

		RatingSummaryProjection summary = foodItemReviewRepository.getRatingSummary(foodItemId);

		return buildRatingSummary(summary);
	}

	private RatingSummaryResponse buildRatingSummary(RatingSummaryProjection summary) {

		long totalReviews = summary.getTotalReviews() != null ? summary.getTotalReviews() : 0L;

		BigDecimal averageRating = summary.getAverageRating() != null
				? BigDecimal.valueOf(summary.getAverageRating()).setScale(2, java.math.RoundingMode.HALF_UP)
				: BigDecimal.ZERO;

		return RatingSummaryResponse.builder().averageRating(averageRating).totalReviews(totalReviews)
				.fiveStarCount(summary.getFiveStarCount() != null ? summary.getFiveStarCount() : 0L)
				.fourStarCount(summary.getFourStarCount() != null ? summary.getFourStarCount() : 0L)
				.threeStarCount(summary.getThreeStarCount() != null ? summary.getThreeStarCount() : 0L)
				.twoStarCount(summary.getTwoStarCount() != null ? summary.getTwoStarCount() : 0L)
				.oneStarCount(summary.getOneStarCount() != null ? summary.getOneStarCount() : 0L).build();
	}

	private CustomerOrder getDeliveredCustomerOrder(Long orderId, Long customerId) {

		CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Order not found"));

		if (order.getStatus() != OrderStatus.DELIVERED) {
			throw new IllegalStateException("Only delivered orders can be reviewed");
		}

		return order;
	}

	private void validateRating(Integer rating) {

		if (rating == null || rating < 1 || rating > 5) {
			throw new IllegalArgumentException("Rating must be between 1 and 5");
		}
	}

	private ReviewResponse toKitchenReviewResponse(KitchenReview review) {

		return ReviewResponse.builder().id(review.getId()).orderId(review.getOrder().getId())
				.customerId(review.getCustomer().getId()).customerName(review.getCustomer().getFullName())
				.kitchenId(review.getKitchen().getId()).kitchenName(review.getKitchen().getKitchenName())
				.rating(review.getRating()).comment(review.getComment()).createdAt(review.getCreatedAt())
				.updatedAt(review.getUpdatedAt()).build();
	}

	private ReviewResponse toFoodItemReviewResponse(FoodItemReview review) {

		return ReviewResponse.builder().id(review.getId()).orderId(review.getOrder().getId())
				.customerId(review.getCustomer().getId()).customerName(review.getCustomer().getFullName())
				.kitchenId(review.getOrder().getKitchen().getId())
				.kitchenName(review.getOrder().getKitchen().getKitchenName()).foodItemId(review.getFoodItem().getId())
				.foodItemName(review.getFoodItem().getName()).rating(review.getRating()).comment(review.getComment())
				.createdAt(review.getCreatedAt()).updatedAt(review.getUpdatedAt()).build();
	}

	@Override
	public void moderateKitchenReview(Long userId, Long reviewId, Boolean visible) {
		if (visible == null) {
			throw new IllegalArgumentException("Visibility cannot be null");
		}
		KitchenReview review = kitchenReviewRepository.findById(reviewId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen review not found"));
		if (!Boolean.TRUE.equals(review.getActive())) {
			throw new IllegalStateException("Cannot moderate a deleted review");
		}
		validateModerationAccess(userId, review.getKitchen().getOwner().getId());

		review.setVisible(visible);
		kitchenReviewRepository.save(review);

		log.info("Kitchen review {} visibility changed to {} by user {}", reviewId, visible, userId);
	}

	@Override
	public void moderateFoodItemReview(Long userId, Long reviewId, Boolean visible) {
		if (visible == null) {
			throw new IllegalArgumentException("Visibility cannot be null");
		}
		FoodItemReview review = foodItemReviewRepository.findById(reviewId)
				.orElseThrow(() -> new IllegalArgumentException("Food item review not found"));
		if (!Boolean.TRUE.equals(review.getActive())) {
			throw new IllegalStateException("Cannot moderate a deleted review");
		}
		Long kitchenOwnerId = review.getOrder().getKitchen().getOwner().getId();

		validateModerationAccess(userId, kitchenOwnerId);

		review.setVisible(visible);
		foodItemReviewRepository.save(review);

		log.info("Food item review {} visibility changed to {} by user {}", reviewId, visible, userId);
	}

	private void validateModerationAccess(Long userId, Long kitchenOwnerId) {

		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

		boolean isSuperAdmin = authentication.getAuthorities().stream()
				.anyMatch(authority -> authority.getAuthority().equals("ROLE_SUPER_ADMIN"));

		if (!isSuperAdmin && !kitchenOwnerId.equals(userId)) {
			throw new org.springframework.security.access.AccessDeniedException(
					"You are not authorized to moderate this review");
		}
	}
}
