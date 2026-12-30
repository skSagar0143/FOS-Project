package com.fos.in.modules.payment.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.payment.entity.PaymentAttempt;

public interface PaymentAttemptRepository extends JpaRepository<PaymentAttempt, Long> {

	List<PaymentAttempt> findAllByPaymentIdOrderByCreatedAtDesc(Long paymentId);

	Optional<PaymentAttempt> findByProviderPaymentId(String providerPaymentId);

	boolean existsByProviderPaymentId(String providerPaymentId);

	long countByPaymentId(Long paymentId);

	Optional<PaymentAttempt> findByPaymentIdAndProviderPaymentId(Long paymentId, String providerPaymentId);
}
