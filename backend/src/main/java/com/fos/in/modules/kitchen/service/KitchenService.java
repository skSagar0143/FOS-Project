package com.fos.in.modules.kitchen.service;

import java.util.List;

import com.fos.in.modules.kitchen.dto.KitchenRequest;
import com.fos.in.modules.kitchen.dto.KitchenResponse;

public interface KitchenService {

	KitchenResponse getKitchenById(Long id);

	List<KitchenResponse> getAllKitchens();

	KitchenResponse createKitchen(KitchenRequest request);

	KitchenResponse updateKitchen(Long id, KitchenRequest request, Long userId);

	void deleteKitchen(Long id);

	KitchenResponse getPublicKitchenById(Long id);

	List<KitchenResponse> getMyKitchens(Long userId);

	List<KitchenResponse> getAccessibleKitchens(Long userId);

	List<KitchenResponse> getPublicKitchens();
}
