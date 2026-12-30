
package com.fos.in.modules.messaging.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class KitchenEmailTestResponse {

	private boolean success;
	private String message;
}
