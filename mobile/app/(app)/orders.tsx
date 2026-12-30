import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";

interface Order { id: number; orderNumber: string; status: string; paymentMethod: string; paymentStatus: string; totalAmount: number; createdAt: string; }
interface OrderPage { content: Order[]; totalElements: number; totalPages: number; }

export default function OrdersScreen() {
  const query = useQuery({ queryKey: ["mobile", "customer-orders"], queryFn: () => getApi<OrderPage>("/customers/orders?page=0&size=30") });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>My orders</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {query.isLoading ? <ActivityIndicator color="#EA580C" size="large" /> : null}
        {query.error ? <View style={styles.empty}><Text style={styles.name}>Orders could not be loaded</Text><Text style={styles.muted}>{getApiErrorMessage(query.error)}</Text><Pressable onPress={() => void query.refetch()}><Text style={styles.action}>Try again</Text></Pressable></View> : null}
        {query.data?.content.length === 0 ? <View style={styles.empty}><Text style={styles.name}>No orders yet</Text><Text style={styles.muted}>Your placed orders will appear here.</Text><Pressable onPress={() => router.replace("/menu")} style={styles.primary}><Text style={styles.primaryText}>Browse menu</Text></Pressable></View> : null}
        {query.data?.content.map((order) => (
          <Pressable key={order.id} onPress={() => router.push({ pathname: "/order/[id]", params: { id: String(order.id) } })} style={styles.card}>
            <View style={styles.row}><Text style={styles.name}>{order.orderNumber}</Text><Text style={styles.status}>{order.status.replaceAll("_", " ")}</Text></View>
            <Text style={styles.muted}>{new Date(order.createdAt).toLocaleString("en-IN")}</Text>
            <View style={[styles.row, { marginTop: 12 }]}><Text style={styles.muted}>{order.paymentMethod} · {order.paymentStatus}</Text><Text style={styles.amount}>₹{Number(order.totalAmount).toFixed(2)}</Text></View>
            <Text style={styles.action}>View order and tracking →</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 40, gap: 12 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  name: { color: "#0F172A", fontSize: 14, fontWeight: "900" },
  status: { color: "#C2410C", backgroundColor: "#FFF7ED", borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5, fontSize: 9, fontWeight: "900" },
  muted: { color: "#64748B", fontSize: 11, marginTop: 6, lineHeight: 17 },
  amount: { color: "#0F172A", fontSize: 15, fontWeight: "900" },
  action: { color: "#C2410C", fontWeight: "800", fontSize: 11, marginTop: 12 },
  empty: { backgroundColor: "#FFFFFF", padding: 24, borderRadius: 16, alignItems: "center" },
  primary: { backgroundColor: "#EA580C", borderRadius: 11, paddingHorizontal: 20, paddingVertical: 13, marginTop: 16 },
  primaryText: { color: "#FFFFFF", fontWeight: "900" },
});