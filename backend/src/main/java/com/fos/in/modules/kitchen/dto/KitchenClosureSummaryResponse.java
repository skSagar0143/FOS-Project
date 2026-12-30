
package com.fos.in.modules.kitchen.dto;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class KitchenClosureSummaryResponse {

	private Long totalUpcomingClosures;

	private LocalDateTime nextClosureStartsAt;

	private LocalDateTime nextClosureEndsAt;

	private String nextClosureReason;
}
