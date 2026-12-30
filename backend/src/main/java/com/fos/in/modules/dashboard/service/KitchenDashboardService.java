
package com.fos.in.modules.dashboard.service;

import com.fos.in.modules.dashboard.dto.KitchenDashboardResponse;

public interface KitchenDashboardService {

	KitchenDashboardResponse getTodayDashboard(Long kitchenId, Long userId);
}
