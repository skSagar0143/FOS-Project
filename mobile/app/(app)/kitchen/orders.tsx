import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi } from "@/services/api";

interface Kitchen { id: number; kitchenName: string; }
interface KitchenOrder { id: number; orderNumber: string; status: string; customerName: string; customerPhone: string; totalAmount: number; paymentMethod: string; paymentStatus: string; createdAt: string; }
const statuses = ["PLACED", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REJECTED"];

export default function KitchenOrdersScreen() {
  const client = useQueryClient();
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchenId = kitchens.data?.[0]?.id;
  const orders = useQuery({ queryKey: ["mobile", "kitchen-orders", kitchenId], queryFn: () => getApi<KitchenOrder[]>(`/kitchen/orders?kitchenId=${kitchenId}`), enabled: Boolean(kitchenId), refetchInterval: 20_000 });
  const action = useMutation({
    mutationFn: async ({ orderId, kind }: { orderId: number; kind: "accept" | "reject" | "start-preparation" | "ready-for-pickup" }) => {
      const url = `/kitchen/orders/${orderId}/${kind}?kitchenId=${kitchenId}`;
      if (kind === "reject") return postApi<KitchenOrder, { reason: string }>(url, { reason: "Rejected by kitchen" });
      return postApi<KitchenOrder>(url);
    },
    onSuccess: async () => { await orders.refetch(); await client.invalidateQueries({ queryKey: ["mobile", "kitchen-dashboard"] }); },
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Kitchen orders</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {!kitchenId && kitchens.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {(kitchens.error || orders.error) ? <Text style={styles.error}>{getApiErrorMessage(kitchens.error || orders.error)}</Text> : null}
        <Text style={styles.section}>{kitchens.data?.[0]?.kitchenName || "Orders"} · {orders.data?.length || 0}</Text>
        {orders.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {orders.data?.length === 0 ? <View style={styles.empty}><Text style={styles.cardTitle}>No orders found</Text><Text style={styles.muted}>New customer orders will appear here.</Text></View> : null}
        {orders.data?.map((order) => (
          <View key={order.id} style={styles.card}>
            <View style={styles.row}><Text style={styles.cardTitle}>{order.orderNumber}</Text><Text style={styles.status}>{order.status.replaceAll("_", " ")}</Text></View>
            <Text style={styles.muted}>{order.customerName} · {order.customerPhone}</Text>
            <Text style={styles.muted}>{new Date(order.createdAt).toLocaleString("en-IN")}</Text>
            <View style={styles.row}><Text style={styles.amount}>₹{Number(order.totalAmount).toFixed(2)}</Text><Text style={styles.muted}>{order.paymentMethod} · {order.paymentStatus}</Text></View>
            {order.status === "PLACED" ? <View style={styles.actions}><Action label="Accept" onPress={() => action.mutate({ orderId: order.id, kind: "accept" })} /><Action label="Reject" danger onPress={() => action.mutate({ orderId: order.id, kind: "reject" })} /></View> : null}
            {order.status === "ACCEPTED" ? <Action label="Start preparation" onPress={() => action.mutate({ orderId: order.id, kind: "start-preparation" })} /> : null}
            {order.status === "PREPARING" ? <Action label="Mark ready for pickup" onPress={() => action.mutate({ orderId: order.id, kind: "ready-for-pickup" })} /> : null}
          </View>
        ))}
        {action.isPending ? <ActivityIndicator color="#EA580C" /> : null}
        {!!action.error && <Text style={styles.error}>{getApiErrorMessage(action.error)}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
function Action({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return <Pressable onPress={onPress} style={[styles.action, danger && styles.danger]}><Text style={[styles.actionText, danger && styles.dangerText]}>{label}</Text></Pressable>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 40, gap: 12 },
  section: { color: "#0F172A", fontSize: 18, fontWeight: "900" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 6 },
  cardTitle: { color: "#0F172A", fontWeight: "900", fontSize: 14 },
  status: { color: "#C2410C", backgroundColor: "#FFF7ED", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, fontSize: 9, fontWeight: "900" },
  muted: { color: "#64748B", fontSize: 11, marginTop: 6 },
  amount: { color: "#0F172A", fontSize: 15, fontWeight: "900" },
  actions: { flexDirection: "row", gap: 8 },
  action: { backgroundColor: "#EA580C", borderRadius: 10, paddingHorizontal: 13, paddingVertical: 11, alignItems: "center", marginTop: 12 },
  actionText: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
  danger: { backgroundColor: "#FEF2F2" },
  dangerText: { color: "#B91C1C" },
  empty: { backgroundColor: "#FFFFFF", borderRadius: 15, padding: 18 },
  error: { color: "#B91C1C", fontSize: 12 },
});