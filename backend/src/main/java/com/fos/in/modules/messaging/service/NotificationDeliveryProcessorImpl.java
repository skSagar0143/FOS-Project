
package com.fos.in.modules.messaging.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.entity.NotificationDelivery;
import com.fos.in.modules.messaging.enums.NotificationDeliveryStatus;
import com.fos.in.modules.messaging.repository.NotificationDeliveryRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationDeliveryProcessorImpl implements NotificationDeliveryProcessor {

	private final NotificationDeliveryRepository deliveryRepository;

	@Value("${app.notification.delivery.batch-size:50}")
	private int batchSize;

	@Value("${app.notification.delivery.retry-delay-seconds:60}")
	private long retryDelaySeconds;

	@Value("${app.notification.delivery.stale-processing-minutes:15}")
	private long staleProcessingMinutes;

	@Override
	@Transactional
	public List<Long> claimBatch() {

		if (batchSize < 1 || batchSize > 500) {
			throw new IllegalStateException("Invalid notification delivery batch size");
		}

		List<NotificationDelivery> deliveries = deliveryRepository.findDueDeliveriesForUpdate(
				NotificationDeliveryStatus.PENDING, LocalDateTime.now(), PageRequest.of(0, batchSize));

		for (NotificationDelivery delivery : deliveries) {

			delivery.setStatus(NotificationDeliveryStatus.PROCESSING);
			delivery.setAttempts(delivery.getAttempts() + 1);
		}

		deliveryRepository.saveAll(deliveries);

		return deliveries.stream().map(NotificationDelivery::getId).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public NotificationDelivery getDelivery(Long deliveryId) {

		return deliveryRepository.findById(deliveryId)
				.orElseThrow(() -> new IllegalArgumentException("Notification delivery not found"));
	}

	@Override
	@Transactional
	public void markSent(Long deliveryId) {

		NotificationDelivery delivery = getProcessingDelivery(deliveryId);

		delivery.setStatus(NotificationDeliveryStatus.SENT);
		delivery.setSentAt(LocalDateTime.now());
		delivery.setLastError(null);
		delivery.setNextAttemptAt(null);

		deliveryRepository.save(delivery);
	}

	@Override
	@Transactional
	public void markFailed(Long deliveryId, String error) {

		NotificationDelivery delivery = getProcessingDelivery(deliveryId);

		String errorMessage = error == null ? "Unknown delivery error" : error;

		delivery.setLastError(errorMessage.substring(0, Math.min(errorMessage.length(), 1000)));

		if (delivery.getAttempts() >= delivery.getMaxAttempts()) {

			delivery.setStatus(NotificationDeliveryStatus.FAILED);
			delivery.setNextAttemptAt(null);

		} else {

			delivery.setStatus(NotificationDeliveryStatus.PENDING);

			int exponent = Math.min(Math.max(delivery.getAttempts() - 1, 0), 6);

			long multiplier = 1L << exponent;

			long delay = retryDelaySeconds > 0 ? Math.min(retryDelaySeconds, 3600L / multiplier) * multiplier : 60L;

			delivery.setNextAttemptAt(LocalDateTime.now().plusSeconds(delay));
		}

		deliveryRepository.save(delivery);
	}

	@Override
	@Transactional
	public void recoverStaleProcessing() {

		if (staleProcessingMinutes < 1) {
			throw new IllegalStateException("Stale processing timeout must be at least one minute");
		}

		LocalDateTime cutoff = LocalDateTime.now().minusMinutes(staleProcessingMinutes);

		List<NotificationDelivery> staleDeliveries = deliveryRepository
				.findAllByStatusAndUpdatedAtBefore(NotificationDeliveryStatus.PROCESSING, cutoff);

		for (NotificationDelivery delivery : staleDeliveries) {

			if (delivery.getAttempts() >= delivery.getMaxAttempts()) {

				delivery.setStatus(NotificationDeliveryStatus.FAILED);
				delivery.setNextAttemptAt(null);

				delivery.setLastError("Maximum attempts reached after stale processing");

			} else {

				delivery.setStatus(NotificationDeliveryStatus.PENDING);
				delivery.setNextAttemptAt(LocalDateTime.now());

				delivery.setLastError("Recovered from stale processing; delivery outcome may be unknown");
			}
		}

		if (!staleDeliveries.isEmpty()) {

			deliveryRepository.saveAll(staleDeliveries);

			log.warn("Recovered stale notification deliveries. count={}", staleDeliveries.size());
		}
	}

	private NotificationDelivery getProcessingDelivery(Long deliveryId) {

		NotificationDelivery delivery = deliveryRepository.findById(deliveryId)
				.orElseThrow(() -> new IllegalArgumentException("Notification delivery not found"));

		if (delivery.getStatus() != NotificationDeliveryStatus.PROCESSING) {
			throw new IllegalStateException("Notification delivery is not in PROCESSING state");
		}

		return delivery;
	}

	@Override
	@Transactional
	public void markPermanentlyFailed(Long deliveryId, String error) {

		NotificationDelivery delivery = getProcessingDelivery(deliveryId);

		String errorMessage = error == null ? "Permanent delivery failure" : error;

		delivery.setStatus(NotificationDeliveryStatus.FAILED);
		delivery.setLastError(errorMessage.substring(0, Math.min(errorMessage.length(), 1000)));
		delivery.setNextAttemptAt(null);

		deliveryRepository.save(delivery);

		log.warn("Notification permanently failed. deliveryId={}", deliveryId);
	}
}
