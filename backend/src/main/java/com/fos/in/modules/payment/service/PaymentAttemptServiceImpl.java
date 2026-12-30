package com.fos.in.modules.payment.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.payment.dto.PaymentAttemptResponse;
import com.fos.in.modules.payment.mapper.PaymentAttemptMapper;
import com.fos.in.modules.payment.repository.PaymentAttemptRepository;
import com.fos.in.modules.payment.repository.PaymentRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PaymentAttemptServiceImpl implements PaymentAttemptService {

	private final PaymentRepository paymentRepository;
	private final PaymentAttemptRepository paymentAttemptRepository;
	private final PaymentAttemptMapper paymentAttemptMapper;

	@Override
	@Transactional(readOnly = true)
	public List<PaymentAttemptResponse> getPaymentAttempts(Long customerId, Long paymentId) {

		paymentRepository.findByIdAndOrderCustomerId(paymentId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Payment record not found"));

		return paymentAttemptRepository.findAllByPaymentIdOrderByCreatedAtDesc(paymentId).stream()
				.map(paymentAttemptMapper::toResponse).toList();
	}
}