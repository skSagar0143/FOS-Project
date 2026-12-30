
package com.fos.in.modules.customer.service;

import com.fos.in.modules.customer.dto.CustomerRegistrationRequest;
import com.fos.in.modules.customer.dto.CustomerResponse;

public interface CustomerService {

	CustomerResponse registerCustomer(CustomerRegistrationRequest request);

	CustomerResponse getCustomerProfile(Long customerId);
}
