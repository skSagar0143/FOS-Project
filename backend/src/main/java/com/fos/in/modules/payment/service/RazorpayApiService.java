
package com.fos.in.modules.payment.service;

import java.util.List;

import com.fos.in.modules.payment.dto.RazorpayOrderRequest;
import com.fos.in.modules.payment.dto.RazorpayOrderResponse;
import com.fos.in.modules.payment.dto.RazorpayPaymentResponse;
import com.fos.in.modules.payment.dto.RazorpayRefundRequest;
import com.fos.in.modules.payment.dto.RazorpayRefundResponse;

public interface RazorpayApiService {

	RazorpayOrderResponse createOrder(RazorpayOrderRequest request);

	RazorpayPaymentResponse getPayment(String paymentId);

	RazorpayRefundResponse createRefund(String paymentId, RazorpayRefundRequest request);

	List<RazorpayRefundResponse> getRefunds(String paymentId);
}
