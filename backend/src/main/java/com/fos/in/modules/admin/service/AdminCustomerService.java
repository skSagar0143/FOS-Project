package com.fos.in.modules.admin.service;

import org.springframework.data.domain.Page;

import com.fos.in.modules.admin.dto.AdminCustomerDetailResponse;
import com.fos.in.modules.admin.dto.AdminCustomerResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.user.enums.UserStatus;

public interface AdminCustomerService {

	Page<AdminCustomerResponse> searchCustomers(String search, UserStatus status, int page, int size);

	AdminCustomerDetailResponse getCustomerDetails(Long customerId);

	AdminCustomerResponse updateCustomerStatus(Long customerId, AdminUserStatusRequest request);
}