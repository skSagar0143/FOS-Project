
package com.fos.in.modules.payment.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefundReconciliationResponse {

	private Long paymentId;

	private int totalProviderRefunds;

	private int recoveredRefunds;

	private int updatedRefunds;

	private int unchangedRefunds;

	private int failedRefunds;
}
