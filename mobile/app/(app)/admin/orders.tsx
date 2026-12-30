import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
interface Order { id: number; orderNumber: string; customerName: string; customerPhone: string; kitchenName: string; status: string; paymentMethod: string; paymentStatus: string; totalAmount: number; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
export default function AdminOrdersScreen() {
  const [search, setSearch] = useState("");
  const query = useQuery({ queryKey: ["mobile", "admin-orders", search], queryFn: () => getApi<Page<Order>>(`/admin/orders?search=${encodeURIComponent(search)}&page=0&size=50`) });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>All orders</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search order, customer or phone" placeholderTextColor="#94A3B8" style={styles.search} />
        <Text style={styles.count}>{query.data?.totalElements || 0} orders</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((order) => <View key={order.id} style={styles.card}>
          <View style={styles.row}><Text style={styles.name}>{order.orderNumber}</Text><Text style={styles.status}>{order.status.replaceAll("_", " ")}</Text></View>
          <Text style={styles.meta}>{order.customerName} · {order.customerPhone}</Text><Text style={styles.meta}>{order.kitchenName} · {new Date(order.createdAt).toLocaleString("en-IN")}</Text>
          <View style={styles.row}><Text style={styles.meta}>{order.paymentMethod} · {order.paymentStatus}</Text><Text style={styles.amount}>₹{Number(order.totalAmount).toFixed(2)}</Text></View>
        </View>)}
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
  content: { padding: 18, gap: 10 },
  search: { height: 46, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 11, paddingHorizontal: 13, color: "#0F172A", backgroundColor: "#FFFFFF" },
  count: { color: "#64748B", fontSize: 11 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 5 },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  status: { color: "#C2410C", backgroundColor: "#FFF7ED", paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, fontSize: 9, fontWeight: "900" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  amount: { color: "#0F172A", fontWeight: "900", fontSize: 14 },
  error: { color: "#B91C1C", fontSize: 12 },
});