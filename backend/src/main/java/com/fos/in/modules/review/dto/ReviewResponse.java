
package com.fos.in.modules.review.dto;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ReviewResponse {

	private Long id;

	private Long orderId;

	private Long customerId;

	private String customerName;

	private Long kitchenId;

	private String kitchenName;

	private Long foodItemId;

	private String foodItemName;

	private Integer rating;

	private String comment;

	private LocalDateTime createdAt;

	private LocalDateTime updatedAt;
}
