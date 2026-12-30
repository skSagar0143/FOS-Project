
package com.fos.in.modules.review.dto;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RatingSummaryResponse {

	private BigDecimal averageRating;

	private Long totalReviews;

	private Long fiveStarCount;

	private Long fourStarCount;

	private Long threeStarCount;

	private Long twoStarCount;

	private Long oneStarCount;
}
