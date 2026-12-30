package com.fos.in.modules.user.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.user.entity.RefreshToken;
import com.fos.in.modules.user.entity.User;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

	Optional<RefreshToken> findByTokenHash(String tokenHash);

	List<RefreshToken> findAllByUser(User user);

	List<RefreshToken> findAllByUserAndRevokedFalse(User user);

	void deleteAllByUser(User user);

	void deleteByExpiresAtBefore(LocalDateTime dateTime);
}
