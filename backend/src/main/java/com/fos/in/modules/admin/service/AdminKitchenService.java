package com.fos.in.modules.admin.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.fos.in.modules.admin.dto.AdminKitchenResponse;
import com.fos.in.modules.admin.dto.AdminKitchenStatusRequest;

public interface AdminKitchenService {

	Page<AdminKitchenResponse> searchKitchens(String search, Boolean adminEnabled, Boolean isOpen, Pageable pageable);

	AdminKitchenResponse getKitchenDetails(Long kitchenId);

	AdminKitchenResponse updateKitchenStatus(Long kitchenId, Long adminId, AdminKitchenStatusRequest request);
}