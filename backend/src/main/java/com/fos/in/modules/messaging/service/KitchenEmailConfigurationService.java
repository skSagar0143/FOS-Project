
package com.fos.in.modules.messaging.service;

import com.fos.in.modules.messaging.dto.KitchenEmailConfigurationRequest;
import com.fos.in.modules.messaging.dto.KitchenEmailConfigurationResponse;
import com.fos.in.modules.messaging.dto.KitchenEmailTestResponse;

public interface KitchenEmailConfigurationService {

	KitchenEmailConfigurationResponse saveConfiguration(Long userId, KitchenEmailConfigurationRequest request);

	KitchenEmailConfigurationResponse getConfiguration(Long userId);

	KitchenEmailTestResponse testEmail(Long userId);
}
