package com.fos.in.modules.payment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.payment.entity.RazorpayWebhookEvent;
import com.fos.in.modules.payment.repository.RazorpayWebhookEventRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RazorpayWebhookEventServiceImpl implements RazorpayWebhookEventService {

	private final RazorpayWebhookEventRepository webhookEventRepository;

	@Override
	@Transactional(propagation = Propagation.REQUIRES_NEW)
	public void registerEvent(String eventId, String eventType) {

		RazorpayWebhookEvent webhookEvent = new RazorpayWebhookEvent();
		webhookEvent.setEventId(eventId);
		webhookEvent.setEventType(eventType);

		webhookEventRepository.saveAndFlush(webhookEvent);
	}

	@Override
	@Transactional(propagation = Propagation.REQUIRES_NEW)
	public void removeEvent(String eventId) {

		webhookEventRepository.deleteByEventId(eventId);
	}
}