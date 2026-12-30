
package com.fos.in.modules.messaging.service;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationRedisSignalService {

	private static final String SIGNAL_KEY = "food-order-system:notification-delivery:pending";

	private final StringRedisTemplate redisTemplate;

	public void signalPendingDeliveries() {
		try {
			redisTemplate.opsForValue().set(SIGNAL_KEY, "1");
		} catch (Exception exception) {
			log.warn("Could not signal notification worker through Redis: {}", exception.getMessage());
		}
	}

	/**
	 * Returns: true = signal consumed false = no signal null = Redis unavailable
	 */
	public Boolean consumeSignal() {
		try {
			String signal = redisTemplate.opsForValue().getAndDelete(SIGNAL_KEY);
			return signal != null;
		} catch (Exception exception) {
			log.warn("Redis signal check failed. Database fallback will be used: {}", exception.getMessage());
			return null;
		}
	}
}
