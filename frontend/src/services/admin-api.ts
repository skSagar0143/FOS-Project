import { getApi } from "@/services/api";

export interface AdminDashboardResponse {
  totalUsers: number;
  totalCustomers: number;
  totalKitchenOwners: number;
  totalKitchenManagers: number;
  totalKitchenStaff: number;
  totalDeliveryPersons: number;
  activeUsers: number;
  pendingUsers: number;
  disabledUsers: number;
  lockedUsers: number;
  totalKitchens: number;
  enabledKitchens: number;
  suspendedKitchens: number;
  openKitchens: number;
  closedKitchens: number;
  totalOrders: number;
  placedOrders: number;
  acceptedOrders: number;
  rejectedOrders: number;
  preparingOrders: number;
  readyForPickupOrders: number;
  outForDeliveryOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalRefunds: number;
  pendingRefunds: number;
  processedRefunds: number;
  failedRefunds: number;
  totalProcessedRefundAmount: number;
  todayOrders: number;
  todayPaidRevenue: number;
}

export const adminApi = {
  getDashboard: () => getApi<AdminDashboardResponse>("/admin/dashboard"),
};
