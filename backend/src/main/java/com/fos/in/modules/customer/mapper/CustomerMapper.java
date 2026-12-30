
package com.fos.in.modules.customer.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.customer.dto.CustomerResponse;
import com.fos.in.modules.user.entity.User;

@Component
public class CustomerMapper {

	public CustomerResponse toResponse(User user) {

		CustomerResponse response = new CustomerResponse();

		response.setId(user.getId());
		response.setFullName(user.getFullName());
		response.setEmail(user.getEmail());
		response.setPhone(user.getPhone());
		response.setStatus(user.getStatus());
		response.setEmailVerified(user.getEmailVerified());
		response.setPhoneVerified(user.getPhoneVerified());
		response.setCreatedAt(user.getCreatedAt());

		return response;
	}
}
