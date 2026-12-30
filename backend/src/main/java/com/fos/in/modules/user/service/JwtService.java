
package com.fos.in.modules.user.service;

import com.fos.in.modules.user.entity.User;

public interface JwtService {

	String generateAccessToken(User user);

	Long getAccessTokenExpirySeconds();
}
