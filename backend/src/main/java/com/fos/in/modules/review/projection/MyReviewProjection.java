package com.fos.in.modules.review.projection;

import java.time.LocalDateTime;

public interface MyReviewProjection {

	Long getId();

	Long getOrderId();

	Long getCustomerId();

	String getCustomerName();

	Long getKitchenId();

	String getKitchenName();

	Long getFoodItemId();

	String getFoodItemName();

	Integer getRating();

	String getComment();

	LocalDateTime getCreatedAt();

	LocalDateTime getUpdatedAt();
}