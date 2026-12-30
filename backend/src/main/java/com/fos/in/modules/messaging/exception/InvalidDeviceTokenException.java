package com.fos.in.modules.messaging.exception;

public class InvalidDeviceTokenException extends RuntimeException {

	private static final long serialVersionUID = 1L;

	public InvalidDeviceTokenException(String message, Throwable cause) {
		super(message, cause);
	}
}