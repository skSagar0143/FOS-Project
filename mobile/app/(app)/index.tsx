import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
import type { AuthUser } from "@/types/auth";
import { stopBackgroundDeliveryLocationUpdates } from "@/services/location";
import { logoutApiSession } from "@/services/api";
import { unregisterNativePushToken } from "@/services/push-notifications";

interface KitchenSummary {
  id: number;
  kitchenName: string;
  isOpen?: boolean;
  adminEnabled?: boolean;
}
interface KitchenMetrics {
  totalOrders: number;
  pendingOrders: number;
  preparingOrders: number;
  readyForPickupOrders: number;
  outForDeliveryOrders: number;
  deliveredOrders: number;
  grossPaidRevenue: number;
}
interface AdminMetrics {
  totalUsers: number;
  totalCustomers: number;
  totalKitchens: number;
  totalOrders: number;
  todayOrders: number;
  todayPaidRevenue: number;
  pendingRefunds: number;
}
interface DeliveryAssignment {
  id: number;
  orderNumber: string;
  assignmentStatus: string;
  deliveryAddress: string;
  totalAmount: number;
}
interface Page<T> { content: T[]; totalElements: number; }

const money = (amount?: number) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function Metric({ label, value }: { label: string; value: string | number }) {
  return <View style={styles.metric}><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>;
}

export default function RoleHomeScreen() {
  const user = useAuthStore((state) => state.user) as AuthUser | null;
  const role = user?.role || "CUSTOMER";

  const adminQuery = useQuery({
    queryKey: ["mobile", "admin-dashboard"],
    queryFn: () => getApi<AdminMetrics>("/admin/dashboard"),
    enabled: role === "SUPER_ADMIN",
  });
  const kitchensQuery = useQuery({
    queryKey: ["mobile", "accessible-kitchens"],
    queryFn: () => getApi<KitchenSummary[]>("/kitchen/accessible"),
    enabled: ["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"].includes(role),
  });
  const kitchenId = kitchensQuery.data?.[0]?.id;
  const kitchenQuery = useQuery({
    queryKey: ["mobile", "kitchen-dashboard", kitchenId],
    queryFn: () => getApi<KitchenMetrics>(`/kitchen/dashboard/today?kitchenId=${kitchenId}`),
    enabled: Boolean(kitchenId),
  });
  const ordersQuery = useQuery({
    queryKey: ["mobile", "customer-orders-preview"],
    queryFn: () => getApi<Page<unknown>>("/customers/orders?page=0&size=5"),
    enabled: role === "CUSTOMER",
  });
  const deliveryQuery = useQuery({
    queryKey: ["mobile", "delivery-active"],
    queryFn: () => getApi<DeliveryAssignment[]>("/delivery/assignments/active"),
    enabled: role === "DELIVERY_PERSON",
  });
  const availabilityQuery = useQuery({
    queryKey: ["mobile", "delivery-availability"],
    queryFn: () => getApi<{ available: boolean }>("/delivery/assignments/availability"),
    enabled: role === "DELIVERY_PERSON",
  });

  const title = role === "SUPER_ADMIN" ? "Admin workspace"
    : role === "KITCHEN_OWNER" ? "Kitchen owner workspace"
    : role === "KITCHEN_MANAGER" || role === "KITCHEN_STAFF" ? "Kitchen workspace"
    : role === "DELIVERY_PERSON" ? "Delivery workspace" : "Your food, your way";

  const loading = role === "SUPER_ADMIN" ? adminQuery.isLoading
    : ["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"].includes(role) ? kitchensQuery.isLoading || (!!kitchenId && kitchenQuery.isLoading)
    : role === "DELIVERY_PERSON" ? deliveryQuery.isLoading || availabilityQuery.isLoading
    : ordersQuery.isLoading;
  const error = role === "SUPER_ADMIN" ? adminQuery.error
    : ["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"].includes(role) ? kitchensQuery.error || kitchenQuery.error
    : role === "DELIVERY_PERSON" ? deliveryQuery.error || availabilityQuery.error
    : ordersQuery.error;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.brandRow}><Text style={styles.brandIcon}>🍲</Text><Text style={styles.brand}>TS Kitchen</Text></View>
          <Pressable onPress={() => void (async () => { try { await stopBackgroundDeliveryLocationUpdates(); } catch {} try { await unregisterNativePushToken(); } catch {} await logoutApiSession(); router.replace("/login"); })()} style={styles.signOut}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.welcome}>
          <Text style={styles.eyebrow}>TAST & SEE</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.greeting}>Hello, {user?.fullName || "there"}</Text>
          <Text style={styles.role}>{role.replaceAll("_", " ")}</Text>
        </View>

        {loading ? <View style={styles.state}><ActivityIndicator color="#EA580C" size="large" /><Text style={styles.stateText}>Loading your workspace…</Text></View> : null}
        {error ? <View style={styles.errorBox}><Text style={styles.errorText}>Unable to load dashboard data. Check your backend connection and account permissions, then pull to refresh by reopening the app.</Text></View> : null}

        {role === "SUPER_ADMIN" ? (
          <>
          <Pressable onPress={() => router.push("/admin")} style={styles.primaryAction}><Text style={styles.primaryActionTitle}>Open admin workspace</Text><Text style={styles.primaryActionSub}>Platform overview and management tools</Text></Pressable>
          <View style={styles.quickGrid}>
            {["Users", "Orders", "Kitchens", "Payments", "Refunds"].map((label) => (
              <Pressable key={label} onPress={() => router.push(`/admin/${label.toLowerCase()}` as never)} style={styles.quickAction}><Text style={styles.quickActionText}>{label}</Text></Pressable>
            ))}
          </View>
          </>
        ) : null}

        {role === "SUPER_ADMIN" && adminQuery.data ? (
          <>
            <Text style={styles.sectionTitle}>Platform overview</Text>
            <View style={styles.grid}>
              <Metric label="Total users" value={adminQuery.data.totalUsers} />
              <Metric label="Customers" value={adminQuery.data.totalCustomers} />
              <Metric label="Kitchens" value={adminQuery.data.totalKitchens} />
              <Metric label="All orders" value={adminQuery.data.totalOrders} />
              <Metric label="Today's orders" value={adminQuery.data.todayOrders} />
              <Metric label="Today's revenue" value={money(adminQuery.data.todayPaidRevenue)} />
              <Metric label="Pending refunds" value={adminQuery.data.pendingRefunds} />
            </View>
          </>
        ) : null}

        {["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"].includes(role) ? (
          <>
            <Text style={styles.sectionTitle}>Your kitchen</Text>
            {kitchensQuery.data?.length ? kitchensQuery.data.map((kitchen) => (
              <View key={kitchen.id} style={styles.kitchenCard}>
                <Text style={styles.cardTitle}>{kitchen.kitchenName}</Text>
                <Text style={styles.cardSub}>Kitchen ID: {kitchen.id} · {kitchen.isOpen ? "Open" : "Closed"}</Text>
              </View>
            )) : !kitchensQuery.isLoading ? (
              <View style={styles.empty}><Text style={styles.cardTitle}>No accessible kitchen found</Text><Text style={styles.cardSub}>Ask the kitchen owner to grant your account access.</Text></View>
            ) : null}
            {kitchenQuery.data ? (
              <View style={styles.grid}>
                <Metric label="Today's orders" value={kitchenQuery.data.totalOrders} />
                <Metric label="Pending" value={kitchenQuery.data.pendingOrders} />
                <Metric label="Preparing" value={kitchenQuery.data.preparingOrders} />
                <Metric label="Ready for pickup" value={kitchenQuery.data.readyForPickupOrders} />
                <Metric label="Out for delivery" value={kitchenQuery.data.outForDeliveryOrders} />
                <Metric label="Delivered" value={kitchenQuery.data.deliveredOrders} />
                <Metric label="Paid revenue" value={money(kitchenQuery.data.grossPaidRevenue)} />
              </View>
            ) : null}
          </>
        ) : null}

        {role === "DELIVERY_PERSON" ? (
          <>
            <View style={styles.actionRow}>
              <Pressable onPress={() => router.push("/messages")} style={styles.quickAction}><Text style={styles.quickActionText}>Messages</Text></Pressable>
              <Pressable onPress={() => router.push("/notifications")} style={styles.quickAction}><Text style={styles.quickActionText}>Alerts</Text></Pressable>
              <Pressable onPress={() => router.push("/account")} style={styles.quickAction}><Text style={styles.quickActionText}>Account</Text></Pressable>
            </View>
            <Pressable onPress={() => router.push("/deliveries")} style={styles.primaryAction}><Text style={styles.primaryActionTitle}>Open delivery assignments</Text><Text style={styles.primaryActionSub}>Manage availability, pickups and active deliveries</Text></Pressable>
            <Text style={styles.sectionTitle}>Delivery status</Text>
            <View style={styles.kitchenCard}>
              <Text style={styles.cardTitle}>{availabilityQuery.data?.available ? "You are available" : "You are offline"}</Text>
              <Text style={styles.cardSub}>Change your availability and share GPS location during an active delivery.</Text>
            </View>
            <Text style={styles.sectionTitle}>Active assignments ({deliveryQuery.data?.length || 0})</Text>
            {deliveryQuery.data?.map((assignment) => (
              <Pressable key={assignment.id} onPress={() => router.push({ pathname: "/delivery/[id]", params: { id: String(assignment.id) } })} style={styles.kitchenCard}>
                <Text style={styles.cardTitle}>Order {assignment.orderNumber}</Text>
                <Text style={styles.cardSub}>{assignment.assignmentStatus} · {assignment.deliveryAddress}</Text>
                <Text style={styles.amount}>{money(assignment.totalAmount)}</Text>
              </Pressable>
            ))}
          </>
        ) : null}

        {["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"].includes(role) ? (
          <>
          <View style={styles.actionRow}>
            <Pressable onPress={() => router.push("/messages")} style={styles.quickAction}><Text style={styles.quickActionText}>Messages</Text></Pressable>
            <Pressable onPress={() => router.push("/notifications")} style={styles.quickAction}><Text style={styles.quickActionText}>Alerts</Text></Pressable>
            <Pressable onPress={() => router.push("/account")} style={styles.quickAction}><Text style={styles.quickActionText}>Account</Text></Pressable>
          </View>
          <Pressable onPress={() => router.push("/kitchen")} style={styles.primaryAction}><Text style={styles.primaryActionTitle}>Open kitchen workspace</Text><Text style={styles.primaryActionSub}>Orders, menu, inventory, staff and delivery operations</Text></Pressable>
          </>
        ) : null}

        {role === "CUSTOMER" ? (
          <>
            <View style={styles.actionRow}>
              <Pressable onPress={() => router.push("/messages")} style={styles.quickAction}><Text style={styles.quickActionText}>Messages</Text></Pressable>
              <Pressable onPress={() => router.push("/notifications")} style={styles.quickAction}><Text style={styles.quickActionText}>Alerts</Text></Pressable>
            </View>
            <Text style={styles.sectionTitle}>Start ordering</Text>
            <Pressable onPress={() => router.push("/menu")} style={styles.primaryAction}>
              <Text style={styles.primaryActionTitle}>Explore the menu</Text>
              <Text style={styles.primaryActionSub}>Browse freshly prepared food from TS Kitchen</Text>
            </Pressable>
            <View style={styles.actionRow}>
              <Pressable onPress={() => router.push("/orders")} style={styles.quickAction}><Text style={styles.quickActionText}>My orders</Text></Pressable>
              <Pressable onPress={() => router.push("/cart")} style={styles.quickAction}><Text style={styles.quickActionText}>My cart</Text></Pressable>
              <Pressable onPress={() => router.push("/account")} style={styles.quickAction}><Text style={styles.quickActionText}>Account</Text></Pressable>
              <Pressable onPress={() => router.push("/addresses")} style={styles.quickAction}><Text style={styles.quickActionText}>Addresses</Text></Pressable>
              <Pressable onPress={() => router.push("/payments")} style={styles.quickAction}><Text style={styles.quickActionText}>Payments</Text></Pressable>
              <Pressable onPress={() => router.push("/reviews")} style={styles.quickAction}><Text style={styles.quickActionText}>Reviews</Text></Pressable>
              <Pressable onPress={() => router.push("/support")} style={styles.quickAction}><Text style={styles.quickActionText}>Support</Text></Pressable>
              <Pressable onPress={() => router.push("/messages")} style={styles.quickAction}><Text style={styles.quickActionText}>Messages</Text></Pressable>
              <Pressable onPress={() => router.push("/notifications")} style={styles.quickAction}><Text style={styles.quickActionText}>Alerts</Text></Pressable>
            </View>
            <View style={styles.kitchenCard}>
              <Text style={styles.cardTitle}>Your recent orders</Text>
              <Text style={styles.cardSub}>{ordersQuery.data?.totalElements ?? 0} orders placed with TS Kitchen</Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 20, paddingBottom: 42 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  brandIcon: { fontSize: 25 },
  brand: { color: "#0F172A", fontSize: 19, fontWeight: "900" },
  signOut: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 12, backgroundColor: "#FFF7ED" },
  signOutText: { color: "#C2410C", fontWeight: "700", fontSize: 12 },
  welcome: { backgroundColor: "#111827", padding: 22, borderRadius: 23, marginBottom: 24 },
  eyebrow: { color: "#FDBA74", fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  title: { color: "#FFFFFF", fontSize: 24, fontWeight: "900", marginTop: 8 },
  greeting: { color: "#E2E8F0", fontSize: 15, marginTop: 10 },
  role: { color: "#CBD5E1", fontSize: 10, marginTop: 5, letterSpacing: 1.2 },
  sectionTitle: { color: "#0F172A", fontSize: 18, fontWeight: "900", marginBottom: 12, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 22 },
  metric: { width: "48%", minHeight: 94, flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 17, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  metricValue: { color: "#0F172A", fontSize: 22, fontWeight: "900" },
  metricLabel: { color: "#64748B", fontSize: 12, marginTop: 7, lineHeight: 17 },
  kitchenCard: { backgroundColor: "#FFFFFF", borderRadius: 17, padding: 16, marginBottom: 11, borderWidth: 1, borderColor: "#E2E8F0" },
  cardTitle: { color: "#0F172A", fontWeight: "800", fontSize: 15 },
  cardSub: { color: "#64748B", fontSize: 12, marginTop: 6, lineHeight: 18 },
  amount: { color: "#C2410C", fontWeight: "900", marginTop: 8 },
  empty: { padding: 18, borderRadius: 17, backgroundColor: "#FFF7ED" },
  primaryAction: { backgroundColor: "#EA580C", borderRadius: 18, padding: 19, marginBottom: 12 },
  primaryActionTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "900" },
  primaryActionSub: { color: "#FFEDD5", fontSize: 12, marginTop: 5 },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginBottom: 18 },
  actionRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  quickAction: { flexGrow: 1, minWidth: "30%", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, padding: 13, alignItems: "center" },
  quickActionText: { color: "#C2410C", fontSize: 12, fontWeight: "900" },
  state: { padding: 28, alignItems: "center", gap: 10 },
  stateText: { color: "#64748B", fontSize: 13 },
  errorBox: { padding: 15, backgroundColor: "#FEF2F2", borderRadius: 14, marginBottom: 16 },
  errorText: { color: "#B91C1C", fontSize: 12, lineHeight: 18 },
});