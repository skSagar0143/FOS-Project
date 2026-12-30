
package com.fos.in.modules.user.service;

import java.util.List;

import com.fos.in.modules.user.dto.RegistrationRequest;
import com.fos.in.modules.user.dto.StaffRegistrationRequest;
import com.fos.in.modules.user.dto.UserResponse;
import com.fos.in.modules.user.dto.UserStatusUpdateRequest;

public interface UserService {

	UserResponse registerUser(RegistrationRequest request);

	UserResponse getUserById(Long id);

	List<UserResponse> getAllUsers();

	UserResponse createStaff(StaffRegistrationRequest request);

	UserResponse updateUserStatus(Long userId, UserStatusUpdateRequest request);

	List<UserResponse> getActiveKitchenOwners();
}
