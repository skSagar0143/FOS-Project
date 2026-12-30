
package com.fos.in.modules.payment.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.payment.entity.RazorpayWebhookEvent;

public interface RazorpayWebhookEventRepository extends JpaRepository<RazorpayWebhookEvent, Long> {

	boolean existsByEventId(String eventId);

	void deleteByEventId(String eventId);
}
