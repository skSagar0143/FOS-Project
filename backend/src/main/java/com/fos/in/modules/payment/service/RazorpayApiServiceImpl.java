package com.fos.in.modules.payment.service;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.fos.in.modules.payment.dto.RazorpayOrderRequest;
import com.fos.in.modules.payment.dto.RazorpayOrderResponse;
import com.fos.in.modules.payment.dto.RazorpayPaymentResponse;
import com.fos.in.modules.payment.dto.RazorpayRefundListResponse;
import com.fos.in.modules.payment.dto.RazorpayRefundRequest;
import com.fos.in.modules.payment.dto.RazorpayRefundResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class RazorpayApiServiceImpl implements RazorpayApiService {

    private final TenantRazorpayConfigurationService configurationService;

    private RestClient client() {
        TenantRazorpayConfigurationService.Credentials credentials = configurationService.getCredentials();
        return RestClient.builder()
                .baseUrl(credentials.baseUrl())
                .defaultHeaders(headers -> headers.setBasicAuth(credentials.keyId(), credentials.keySecret()))
                .defaultHeader(HttpHeaders.CONTENT_TYPE, "application/json")
                .build();
    }

    @Override
    public RazorpayOrderResponse createOrder(RazorpayOrderRequest request) {
        try {
            RazorpayOrderResponse response = client().post().uri("/orders").body(request).retrieve()
                    .body(RazorpayOrderResponse.class);
            if (response == null || response.getId() == null || response.getId().isBlank()) {
                throw new IllegalStateException("Invalid response received from Razorpay");
            }
            log.info("Razorpay order created: {}", response.getId());
            return response;
        } catch (RestClientResponseException exception) {
            log.error("Razorpay order API error. Status: {}, Response: {}", exception.getStatusCode(),
                    exception.getResponseBodyAsString());
            throw new IllegalStateException("Unable to create Razorpay order", exception);
        } catch (ResourceAccessException exception) {
            log.error("Razorpay order API connection failure: {}", exception.getMessage());
            throw new IllegalStateException("Unable to connect to Razorpay while creating order", exception);
        }
    }

    @Override
    public RazorpayPaymentResponse getPayment(String paymentId) {
        try {
            RazorpayPaymentResponse response = client().get().uri("/payments/{paymentId}", paymentId)
                    .retrieve().body(RazorpayPaymentResponse.class);
            if (response == null || response.getId() == null || response.getId().isBlank()) {
                throw new IllegalStateException("Invalid payment response received from Razorpay");
            }
            return response;
        } catch (RestClientResponseException exception) {
            log.error("Razorpay payment fetch failed. Status: {}, Response: {}", exception.getStatusCode(),
                    exception.getResponseBodyAsString());
            throw new IllegalStateException("Unable to fetch payment details from Razorpay", exception);
        } catch (ResourceAccessException exception) {
            log.error("Razorpay payment fetch connection failure: {}", exception.getMessage());
            throw new IllegalStateException("Unable to connect to Razorpay while fetching payment", exception);
        }
    }

    @Override
    public RazorpayRefundResponse createRefund(String paymentId, RazorpayRefundRequest request) {
        try {
            RazorpayRefundResponse response = client().post().uri("/payments/{paymentId}/refund", paymentId)
                    .body(request).retrieve().body(RazorpayRefundResponse.class);
            if (response == null || response.getId() == null || response.getId().isBlank()) {
                throw new IllegalStateException("Invalid Razorpay refund response");
            }
            log.info("Razorpay refund created: {}", response.getId());
            return response;
        } catch (RestClientResponseException exception) {
            log.error("Razorpay refund API failed. Status: {}, Response: {}", exception.getStatusCode(),
                    exception.getResponseBodyAsString());
            throw new IllegalStateException("Unable to create Razorpay refund", exception);
        } catch (ResourceAccessException exception) {
            log.error("Razorpay refund connection failure. Payment ID: {}. Refund outcome may be uncertain: {}",
                    paymentId, exception.getMessage());
            throw new IllegalStateException(
                    "Razorpay refund outcome is uncertain. Reconcile the refund before retrying.", exception);
        }
    }

    @Override
    public List<RazorpayRefundResponse> getRefunds(String paymentId) {
        try {
            RazorpayRefundListResponse response = client().get()
                    .uri("/payments/{paymentId}/refunds", paymentId).retrieve().body(RazorpayRefundListResponse.class);
            if (response == null || response.getItems() == null) {
                throw new IllegalStateException("Invalid refund list response from Razorpay");
            }
            log.info("Fetched {} refunds for payment {}", response.getItems().size(), paymentId);
            return response.getItems();
        } catch (RestClientResponseException exception) {
            log.error("Razorpay refund fetch failed. Status: {}, Response: {}", exception.getStatusCode(),
                    exception.getResponseBodyAsString());
            throw new IllegalStateException("Unable to fetch refunds from Razorpay", exception);
        } catch (ResourceAccessException exception) {
            log.error("Razorpay refund fetch connection failure for payment {}", paymentId, exception);
            throw new IllegalStateException("Unable to connect to Razorpay while fetching refunds", exception);
        }
    }
}
