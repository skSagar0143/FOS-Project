
package com.fos.in.modules.user.dto;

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
public class AuthStatusResponse {

	private boolean authenticated;

	private Long userId;

	private String email;

	private String role;

	private String accountStatus;

}
