
package com.fos.in.modules.payment.service;

import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.payment.dto.OnlinePaymentResponse;
import com.fos.in.modules.payment.dto.PaymentResponse;
import com.fos.in.modules.payment.dto.PaymentVerificationRequest;
import com.fos.in.modules.payment.dto.PaymentVerificationResponse;

public interface PaymentService {

	PaymentResponse createCodPayment(CustomerOrder order);

	PaymentResponse confirmCodPayment(CustomerOrder order);

	OnlinePaymentResponse createOnlinePayment(CustomerOrder order);

	PaymentVerificationResponse verifyOnlinePayment(Long customerId, PaymentVerificationRequest request);
}
