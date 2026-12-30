
package com.fos.in.modules.address.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.address.entity.CustomerAddress;

public interface CustomerAddressRepository extends JpaRepository<CustomerAddress, Long> {

	List<CustomerAddress> findAllByCustomerIdOrderByDefaultAddressDescCreatedAtDesc(Long customerId);

	Optional<CustomerAddress> findByIdAndCustomerId(Long id, Long customerId);

	Optional<CustomerAddress> findByCustomerIdAndDefaultAddressTrue(Long customerId);

	boolean existsByCustomerId(Long customerId);

	void deleteAllByCustomerId(Long customerId);
}
