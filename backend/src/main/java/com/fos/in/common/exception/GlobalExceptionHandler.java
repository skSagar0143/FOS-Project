
package com.fos.in.common.exception;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.common.dto.ApiErrorResponse;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ApiErrorResponse> handleValidationException(MethodArgumentNotValidException exception,
			HttpServletRequest request) {

		Map<String, String> validationErrors = new LinkedHashMap<>();

		exception.getBindingResult().getFieldErrors()
				.forEach(error -> validationErrors.put(error.getField(), error.getDefaultMessage()));

		ApiErrorResponse response = ApiErrorResponse.builder().status(HttpStatus.BAD_REQUEST.value())
				.error(HttpStatus.BAD_REQUEST.getReasonPhrase()).message("Request validation failed")
				.path(request.getRequestURI()).timestamp(LocalDateTime.now()).validationErrors(validationErrors)
				.build();

		return ResponseEntity.badRequest().body(response);
	}

	@ExceptionHandler(ConstraintViolationException.class)
	public ResponseEntity<ApiErrorResponse> handleConstraintViolation(ConstraintViolationException exception,
			HttpServletRequest request) {

		Map<String, String> validationErrors = new LinkedHashMap<>();

		exception.getConstraintViolations().forEach(
				violation -> validationErrors.put(violation.getPropertyPath().toString(), violation.getMessage()));

		ApiErrorResponse response = ApiErrorResponse.builder().status(HttpStatus.BAD_REQUEST.value())
				.error(HttpStatus.BAD_REQUEST.getReasonPhrase()).message("Request validation failed")
				.path(request.getRequestURI()).timestamp(LocalDateTime.now()).validationErrors(validationErrors)
				.build();

		return ResponseEntity.badRequest().body(response);
	}

	@ExceptionHandler({ HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
			MissingServletRequestParameterException.class })
	public ResponseEntity<ApiErrorResponse> handleInvalidRequest(Exception exception, HttpServletRequest request) {

		return buildResponse(HttpStatus.BAD_REQUEST, "Invalid or missing request data", request);
	}

	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<ApiErrorResponse> handleBadRequest(IllegalArgumentException exception,
			HttpServletRequest request) {

		return buildResponse(HttpStatus.BAD_REQUEST, exception.getMessage(), request);
	}

	@ExceptionHandler(IllegalStateException.class)
	public ResponseEntity<ApiErrorResponse> handleConflict(IllegalStateException exception,
			HttpServletRequest request) {

		return buildResponse(HttpStatus.CONFLICT, exception.getMessage(), request);
	}

	@ExceptionHandler(DataIntegrityViolationException.class)
	public ResponseEntity<ApiErrorResponse> handleDataIntegrityViolation(DataIntegrityViolationException exception,
			HttpServletRequest request) {

		log.warn("Database constraint violation for request: {}", request.getRequestURI());

		return buildResponse(HttpStatus.CONFLICT, "The request conflicts with existing data", request);
	}

	@ExceptionHandler(ResponseStatusException.class)
	public ResponseEntity<ApiErrorResponse> handleResponseStatusException(ResponseStatusException exception,
			HttpServletRequest request) {

		HttpStatus status = HttpStatus.valueOf(exception.getStatusCode().value());

		String message = exception.getReason() != null ? exception.getReason() : status.getReasonPhrase();

		return buildResponse(status, message, request);
	}

	@ExceptionHandler(AccessDeniedException.class)
	public ResponseEntity<ApiErrorResponse> handleAccessDenied(AccessDeniedException exception,
			HttpServletRequest request) {

		log.warn("Access denied for request: {}", request.getRequestURI());

		return buildResponse(HttpStatus.FORBIDDEN, "You do not have permission to access this resource", request);
	}

	@ExceptionHandler(HttpRequestMethodNotSupportedException.class)
	public ResponseEntity<ApiErrorResponse> handleMethodNotSupported(HttpRequestMethodNotSupportedException exception,
			HttpServletRequest request) {

		return buildResponse(HttpStatus.METHOD_NOT_ALLOWED, "HTTP method not supported for this endpoint", request);
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ApiErrorResponse> handleGlobalException(Exception exception, HttpServletRequest request) {

		log.error("Unexpected application error for request: {}", request.getRequestURI(), exception);

		return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred", request);
	}

	private ResponseEntity<ApiErrorResponse> buildResponse(HttpStatus status, String message,
			HttpServletRequest request) {

		ApiErrorResponse response = ApiErrorResponse.builder().status(status.value()).error(status.getReasonPhrase())
				.message(message).path(request.getRequestURI()).timestamp(LocalDateTime.now()).build();

		return ResponseEntity.status(status).body(response);
	}
}
