package com.fos.in.modules.delivery.service;

import java.math.BigDecimal;

import com.fos.in.modules.delivery.dto.DeliveryFeeResponse;
import com.fos.in.modules.address.entity.CustomerAddress;
import com.fos.in.modules.kitchen.entity.Kitchen;

public interface DeliveryFeeService {

	DeliveryFeeResponse calculateDeliveryFee(Kitchen kitchen, CustomerAddress customerAddress,
			BigDecimal orderSubtotal);
}