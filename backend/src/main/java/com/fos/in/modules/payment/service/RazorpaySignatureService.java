
package com.fos.in.modules.payment.service;

public interface RazorpaySignatureService {

	boolean verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature);

}
