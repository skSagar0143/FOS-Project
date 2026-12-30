package com.fos.in.modules.delivery.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.delivery.dto.DeliveryAssignmentResponse;
import com.fos.in.modules.delivery.entity.DeliveryAssignment;

@Component
public class DeliveryAssignmentMapper {

	public DeliveryAssignmentResponse toResponse(DeliveryAssignment assignment) {

		var order = assignment.getOrder();

		String deliveryAddress = String.join(", ", order.getAddressLine1(),
				order.getAddressLine2() != null ? order.getAddressLine2() : "",
				order.getLandmark() != null ? order.getLandmark() : "", order.getCity(), order.getState(),
				order.getPincode());

		return DeliveryAssignmentResponse.builder().id(assignment.getId()).orderId(order.getId())
				.orderNumber(order.getOrderNumber()).deliveryPersonId(assignment.getDeliveryPerson().getId())
				.deliveryPersonName(assignment.getDeliveryPerson().getFullName()).customerName(order.getDeliveryName())
				.customerPhone(order.getDeliveryPhone()).deliveryAddress(deliveryAddress)
				.orderStatus(order.getStatus().name()).assignedAt(assignment.getAssignedAt())
				.pickedUpAt(assignment.getPickedUpAt()).deliveredAt(assignment.getDeliveredAt())
				.deliveryNote(assignment.getDeliveryNote()).build();
	}
}