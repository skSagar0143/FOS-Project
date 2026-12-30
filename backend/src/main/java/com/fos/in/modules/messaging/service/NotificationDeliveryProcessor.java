package com.fos.in.modules.messaging.service;

import java.util.List;

import com.fos.in.modules.messaging.entity.NotificationDelivery;

public interface NotificationDeliveryProcessor {

	List<Long> claimBatch();

	NotificationDelivery getDelivery(Long deliveryId);

	void markSent(Long deliveryId);

	void markFailed(Long deliveryId, String error);

	void recoverStaleProcessing();

	void markPermanentlyFailed(Long deliveryId, String error);
}
