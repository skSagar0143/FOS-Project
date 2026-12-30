package com.fos.in.modules.payment.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayWebhookRequest {

    private String event;

    private RazorpayWebhookPayload payload;
}