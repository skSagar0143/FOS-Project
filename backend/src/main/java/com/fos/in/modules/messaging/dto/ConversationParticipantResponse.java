
package com.fos.in.modules.messaging.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ConversationParticipantResponse {

	private Long userId;

	private String fullName;

	private String role;
}
