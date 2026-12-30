package com.fos.in.modules.order.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.order.entity.OrderStatusHistory;

public interface OrderStatusHistoryRepository extends JpaRepository<OrderStatusHistory, Long> {

	List<OrderStatusHistory> findAllByOrderIdOrderByCreatedAtAsc(Long orderId);
}