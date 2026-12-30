
package com.fos.in.modules.messaging.dto;

import com.fos.in.modules.messaging.enums.MessageType;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SendMessageRequest {

	@NotNull(message = "Message type is required")
	private MessageType messageType;

	@Size(max = 5000, message = "Message cannot exceed 5000 characters")
	private String content;

	@Size(max = 2000, message = "Attachment URL cannot exceed 2000 characters")
	private String attachmentUrl;
}
