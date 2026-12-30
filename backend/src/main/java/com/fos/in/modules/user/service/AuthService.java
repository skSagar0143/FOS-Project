
package com.fos.in.modules.user.service;

import com.fos.in.modules.user.dto.AuthResponse;
import com.fos.in.modules.user.dto.AuthStatusResponse;
import com.fos.in.modules.user.dto.LoginRequest;
import com.fos.in.modules.user.dto.RegistrationRequest;

public interface AuthService {

	AuthResponse register(RegistrationRequest request);

	AuthResponse login(LoginRequest request);

	AuthResponse refreshAccessToken(String refreshToken);

	void logout(String refreshToken);
	
	AuthStatusResponse getCurrentUser(String email);
}
