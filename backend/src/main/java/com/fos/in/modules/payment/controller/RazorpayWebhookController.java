package com.fos.in.modules.payment.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.payment.service.RazorpayWebhookService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/webhooks/razorpay")
@RequiredArgsConstructor
public class RazorpayWebhookController {

	private final RazorpayWebhookService webhookService;

	@PostMapping({"", "/{tenantId}"})
	public ResponseEntity<Void> handleWebhook(@org.springframework.web.bind.annotation.PathVariable(required = false) String tenantId,
			@RequestBody String payload,
			@RequestHeader("X-Razorpay-Signature") String signature,
			@RequestHeader("X-Razorpay-Event-Id") String eventId) {

		webhookService.processWebhook(payload, signature, eventId);

		return ResponseEntity.ok().build();
	}

}