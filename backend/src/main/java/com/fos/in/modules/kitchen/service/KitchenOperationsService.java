
package com.fos.in.modules.kitchen.service;

import java.util.List;

import com.fos.in.modules.kitchen.dto.KitchenClosureRequest;
import com.fos.in.modules.kitchen.dto.KitchenClosureResponse;
import com.fos.in.modules.kitchen.dto.KitchenClosureSummaryResponse;
import com.fos.in.modules.kitchen.dto.KitchenOperatingHoursResponse;
import com.fos.in.modules.kitchen.dto.KitchenOperationalStatusResponse;
import com.fos.in.modules.kitchen.dto.UpdateKitchenOperatingHoursRequest;

public interface KitchenOperationsService {

	List<KitchenOperatingHoursResponse> getOperatingHours(Long kitchenId, Long userId);

	List<KitchenOperatingHoursResponse> updateOperatingHours(Long kitchenId, UpdateKitchenOperatingHoursRequest request,
			Long userId);

	KitchenClosureResponse createClosure(Long kitchenId, KitchenClosureRequest request, Long userId);

	List<KitchenClosureResponse> getClosures(Long kitchenId, Long userId);

	void cancelClosure(Long kitchenId, Long closureId, Long userId);

	KitchenOperationalStatusResponse getOperationalStatus(Long kitchenId);

	KitchenOperationalStatusResponse updateManualAvailability(Long kitchenId, Long userId, boolean isOpen);

	KitchenClosureSummaryResponse getClosureSummary(Long kitchenId, Long userId);
}
