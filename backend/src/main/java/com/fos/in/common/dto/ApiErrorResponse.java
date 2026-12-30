
package com.fos.in.common.dto;

import java.time.LocalDateTime;
import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApiErrorResponse {

	private int status;

	private String error;

	private String message;

	private String path;

	private LocalDateTime timestamp;

	private Map<String, String> validationErrors;
}
