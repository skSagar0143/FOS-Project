import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
interface Payment { id: number; orderId: number; orderNumber: string; paymentMethod: string; paymentStatus: string; amount: number; currency: string; paymentProvider?: string; paidAt?: string; createdAt: string; }
export default function CustomerPaymentsScreen() {
  const query = useQuery({ queryKey: ["mobile", "customer-payments"], queryFn: () => getApi<Payment[]>("/customers/payments") });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Payments</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.map((payment) => <Pressable key={payment.id} onPress={() => router.push({ pathname: "/order/[id]", params: { id: String(payment.orderId) } })} style={styles.card}>
          <View style={styles.row}><Text style={styles.name}>{payment.orderNumber}</Text><Text style={styles.status}>{payment.paymentStatus}</Text></View>
          <Text style={styles.meta}>{payment.paymentMethod} · {payment.paymentProvider || "Payment"}</Text>
          <View style={styles.row}><Text style={styles.meta}>{new Date(payment.paidAt || payment.createdAt).toLocaleString("en-IN")}</Text><Text style={styles.amount}>₹{Number(payment.amount).toFixed(2)}</Text></View>
        </Pressable>)}
        {query.data?.length === 0 ? <Text style={styles.meta}>No payments found.</Text> : null}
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
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 5 },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  status: { color: "#C2410C", fontSize: 9, fontWeight: "900", backgroundColor: "#FFF7ED", padding: 6, borderRadius: 7 },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  amount: { color: "#0F172A", fontWeight: "900", fontSize: 14 },
  error: { color: "#B91C1C", fontSize: 12 },
});