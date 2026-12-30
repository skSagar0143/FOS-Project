
package com.fos.in.modules.kitchen.dto;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class KitchenClosureResponse {

	private Long id;
	private LocalDateTime startsAt;
	private LocalDateTime endsAt;
	private String reason;
	private LocalDateTime createdAt;
}
