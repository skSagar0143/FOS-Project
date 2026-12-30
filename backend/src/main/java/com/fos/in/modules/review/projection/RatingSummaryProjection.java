package com.fos.in.modules.review.projection;

public interface RatingSummaryProjection {

	Double getAverageRating();

	Long getTotalReviews();

	Long getFiveStarCount();

	Long getFourStarCount();

	Long getThreeStarCount();

	Long getTwoStarCount();

	Long getOneStarCount();
}