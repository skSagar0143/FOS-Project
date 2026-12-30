package com.fos.in.modules.order.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.order.dto.OrderStatusHistoryResponse;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.entity.OrderStatusHistory;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.repository.OrderStatusHistoryRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class OrderStatusHistoryServiceImpl implements OrderStatusHistoryService {

	private final OrderStatusHistoryRepository historyRepository;

	@Override
	public void recordStatusChange(CustomerOrder order, OrderStatus status, String description) {

		OrderStatusHistory history = new OrderStatusHistory();

		history.setOrder(order);
		history.setStatus(status);
		history.setDescription(description);

		historyRepository.save(history);
	}

	@Override
	@Transactional(readOnly = true)
	public List<OrderStatusHistoryResponse> getOrderTimeline(Long orderId) {

		return historyRepository.findAllByOrderIdOrderByCreatedAtAsc(orderId).stream()
				.map(history -> OrderStatusHistoryResponse.builder().status(history.getStatus())
						.description(history.getDescription()).createdAt(history.getCreatedAt()).build())
				.toList();
	}
}