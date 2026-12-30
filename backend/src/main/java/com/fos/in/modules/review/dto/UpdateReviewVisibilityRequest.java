package com.fos.in.modules.review.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateReviewVisibilityRequest {

	@NotNull
	private Boolean visible;
}