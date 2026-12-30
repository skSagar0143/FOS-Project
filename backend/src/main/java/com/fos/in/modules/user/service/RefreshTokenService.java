
package com.fos.in.modules.user.service;

import com.fos.in.modules.user.entity.User;

public interface RefreshTokenService {

	String createRefreshToken(User user);

	User validateRefreshToken(String refreshToken);

	String rotateRefreshToken(String refreshToken);

	void revokeRefreshToken(String refreshToken);

	void revokeAllUserTokens(User user);
}
