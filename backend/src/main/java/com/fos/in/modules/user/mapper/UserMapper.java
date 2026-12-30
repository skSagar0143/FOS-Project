
package com.fos.in.modules.user.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.user.dto.RegistrationRequest;
import com.fos.in.modules.user.dto.StaffRegistrationRequest;
import com.fos.in.modules.user.dto.UserResponse;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;

@Component
public class UserMapper {

	public User toEntity(RegistrationRequest request, String encodedPassword, UserRole role) {

		return User.builder().fullName(request.getFullName()).email(request.getEmail()).phone(request.getPhone())
				.passwordHash(encodedPassword).role(role).status(UserStatus.PENDING).emailVerified(false)
				.phoneVerified(false).failedLoginAttempts(0).build();
	}

	public UserResponse toResponse(User user) {

		return UserResponse.builder().id(user.getId()).fullName(user.getFullName()).email(user.getEmail())
				.phone(user.getPhone()).role(user.getRole()).status(user.getStatus())
				.deliveryAvailable(user.getDeliveryAvailable()).emailVerified(user.getEmailVerified()).phoneVerified(user.getPhoneVerified())
				.createdAt(user.getCreatedAt()).updatedAt(user.getUpdatedAt()).build();
	}

	public User toEntity(StaffRegistrationRequest request, String encodedPassword, UserRole role) {

		User user = new User();

		user.setFullName(request.getFullName());
		user.setEmail(request.getEmail());
		user.setPhone(request.getPhone());
		user.setPasswordHash(encodedPassword);
		user.setRole(role);
		user.setStatus(UserStatus.PENDING);
		user.setEmailVerified(false);
		user.setPhoneVerified(false);
		user.setFailedLoginAttempts(0);

		return user;
	}

}
