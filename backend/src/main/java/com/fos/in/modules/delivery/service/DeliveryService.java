package com.fos.in.modules.delivery.service;

import java.math.BigDecimal;
import java.util.List;

import com.fos.in.modules.delivery.dto.AssignDeliveryRequest;
import com.fos.in.modules.delivery.dto.DeliveryAssignmentResponse;
import com.fos.in.modules.delivery.dto.KitchenDeliveryPersonResponse;
import com.fos.in.modules.payment.dto.PaymentResponse;

public interface DeliveryService {

	DeliveryAssignmentResponse assignDelivery(Long orderId, Long kitchenId, Long userId, AssignDeliveryRequest request);

	List<DeliveryAssignmentResponse> getKitchenDeliveries(Long kitchenId, Long userId);

	List<KitchenDeliveryPersonResponse> getKitchenDeliveryPeople(Long kitchenId, Long userId);

	boolean getMyAvailability(Long deliveryPersonId);

	boolean updateMyAvailability(Long deliveryPersonId, boolean available);

	List<DeliveryAssignmentResponse> getMyDeliveries(Long deliveryPersonId);

	List<DeliveryAssignmentResponse> getMyActiveDeliveries(Long deliveryPersonId);

	DeliveryAssignmentResponse getDeliveryDetails(Long deliveryPersonId, Long assignmentId);

	DeliveryAssignmentResponse respondToAssignment(Long deliveryPersonId, Long assignmentId, boolean accepted, String reason);

	DeliveryAssignmentResponse pickupOrder(Long deliveryPersonId, Long assignmentId);

	DeliveryAssignmentResponse completeDelivery(Long deliveryPersonId, Long assignmentId, String deliveryNote);

	void updateMyLocation(Long deliveryPersonId, Long assignmentId, BigDecimal latitude, BigDecimal longitude);

	PaymentResponse collectCash(Long assignmentId, Long deliveryPersonId);
}