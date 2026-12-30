package com.fos.in.modules.admin.controller;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminOrderDetailResponse;
import com.fos.in.modules.admin.dto.AdminOrderResponse;
import com.fos.in.modules.admin.service.AdminOrderService;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminOrderController {

	private final AdminOrderService adminOrderService;

	// Search and filter orders
	@GetMapping
	public Page<AdminOrderResponse> searchOrders(

			@RequestParam(required = false) String search,

			@RequestParam(required = false) OrderStatus orderStatus,

			@RequestParam(required = false) PaymentStatus paymentStatus,

			@RequestParam(required = false) PaymentMethod paymentMethod,

			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,

			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,

			@RequestParam(defaultValue = "0") int page,

			@RequestParam(defaultValue = "20") int size,

			@RequestParam(defaultValue = "createdAt") String sortBy,

			@RequestParam(defaultValue = "DESC") String direction) {

		return adminOrderService.searchOrders(search, orderStatus, paymentStatus, paymentMethod, startDate, endDate,
				page, size, sortBy, direction);
	}

	// Complete order details
	@GetMapping("/{orderId}")
	public AdminOrderDetailResponse getOrderDetails(@PathVariable Long orderId) {

		return adminOrderService.getOrderDetails(orderId);
	}

	// Delayed orders
	@GetMapping("/delayed")
	public Page<AdminOrderResponse> getDelayedOrders(

			@RequestParam(defaultValue = "30") long olderThanMinutes,

			@RequestParam(defaultValue = "0") int page,

			@RequestParam(defaultValue = "20") int size) {

		return adminOrderService.getDelayedOrders(olderThanMinutes, page, size);
	}
}