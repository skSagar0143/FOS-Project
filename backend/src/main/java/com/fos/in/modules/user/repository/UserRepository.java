
package com.fos.in.modules.user.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;

public interface UserRepository extends JpaRepository<User, Long> {

	Optional<User> findByEmail(String email);

	Optional<User> findByPhone(String phone);

	boolean existsByEmail(String email);

	boolean existsByPhone(String phone);

	Optional<User> findByEmailAndStatus(String email, UserStatus status);

	boolean existsByRole(UserRole role);

	List<User> findAllByRoleInAndStatus(List<UserRole> roles, UserStatus status);

	long countByRole(UserRole role);

	long countByStatus(UserStatus status);

	long countByRoleAndStatus(UserRole role, UserStatus status);

	@Query("""
			SELECT u FROM User u
			WHERE (:search IS NULL
			    OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR u.phone LIKE CONCAT('%', :search, '%'))
			AND (:role IS NULL OR u.role = :role)
			AND (:status IS NULL OR u.status = :status)
			""")
	Page<User> searchAdminUsers(@Param("search") String search, @Param("role") UserRole role,
			@Param("status") UserStatus status, Pageable pageable);

	@Query("""
			SELECT u
			FROM User u
			WHERE u.role = com.fos.in.modules.user.enums.UserRole.CUSTOMER
			AND (:search IS NULL
			    OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR u.phone LIKE CONCAT('%', :search, '%'))
			AND (:status IS NULL OR u.status = :status)
			""")
	Page<User> searchCustomers(@Param("search") String search, @Param("status") UserStatus status, Pageable pageable);

	@Query("""
			SELECT u
			FROM User u
			WHERE u.role = :role
			AND (:search IS NULL
			    OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR u.phone LIKE CONCAT('%', :search, '%'))
			AND (:status IS NULL OR u.status = :status)
			""")
	Page<User> searchUsersByRole(@Param("role") UserRole role, @Param("search") String search,
			@Param("status") UserStatus status, Pageable pageable);

	long countByRoleAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(UserRole role, LocalDateTime start,
			LocalDateTime end);

	List<User> findAllByRoleAndStatus(UserRole role, UserStatus status);
}
