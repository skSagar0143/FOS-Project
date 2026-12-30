package com.fos.in.modules.delivery.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.delivery.entity.DeliveryAssignment;

public interface DeliveryAssignmentRepository extends JpaRepository<DeliveryAssignment, Long> {

	Optional<DeliveryAssignment> findByOrderId(Long orderId);

	List<DeliveryAssignment> findAllByDeliveryPersonIdOrderByAssignedAtDesc(Long deliveryPersonId);

	List<DeliveryAssignment> findAllByOrder_Kitchen_IdOrderByAssignedAtDesc(Long kitchenId);

	List<DeliveryAssignment> findAllByDeliveryPersonIdAndDeliveredAtIsNullOrderByAssignedAtDesc(Long deliveryPersonId);

	boolean existsByOrderId(Long orderId);

	boolean existsByOrderIdAndDeliveryPersonId(Long orderId, Long deliveryPersonId);

	long countByDeliveryPersonId(Long deliveryPersonId);

	long countByDeliveryPersonIdAndDeliveredAtIsNotNull(Long deliveryPersonId);

	long countByDeliveryPersonIdAndDeliveredAtIsNull(Long deliveryPersonId);

	Page<DeliveryAssignment> findAllByDeliveryPersonIdOrderByAssignedAtDesc(Long deliveryPersonId, Pageable pageable);
}