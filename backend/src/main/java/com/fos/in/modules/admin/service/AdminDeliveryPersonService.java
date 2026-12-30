package com.fos.in.modules.admin.service;

import org.springframework.data.domain.Page;

import com.fos.in.modules.admin.dto.AdminDeliveryPersonDetailResponse;
import com.fos.in.modules.admin.dto.AdminDeliveryPersonResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.user.enums.UserStatus;

public interface AdminDeliveryPersonService {

	Page<AdminDeliveryPersonResponse> searchDeliveryPersons(String search, UserStatus status, int page, int size);

	AdminDeliveryPersonDetailResponse getDeliveryPersonDetails(Long deliveryPersonId);

	AdminDeliveryPersonResponse updateDeliveryPersonStatus(Long deliveryPersonId, AdminUserStatusRequest request);
}