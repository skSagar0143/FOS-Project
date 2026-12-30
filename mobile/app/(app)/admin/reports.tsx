import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
export default function AdminReportsScreen() {
  const now = new Date();
  const end = now.toISOString().slice(0, 10);
  const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const range = `startDate=${start}&endDate=${end}`;
  const revenue = useQuery({ queryKey: ["mobile", "admin-revenue", range], queryFn: () => getApi<unknown>(`/admin/reports/revenue?${range}&groupBy=DAILY`) });
  const orders = useQuery({ queryKey: ["mobile", "admin-order-analytics", range], queryFn: () => getApi<unknown>(`/admin/reports/orders?${range}`) });
  const customers = useQuery({ queryKey: ["mobile", "admin-customer-analytics", range], queryFn: () => getApi<unknown>(`/admin/reports/customers?${range}`) });
  const kitchens = useQuery({ queryKey: ["mobile", "admin-kitchen-performance", range], queryFn: () => getApi<unknown>(`/admin/reports/kitchens/performance?${range}`) });
  const payments = useQuery({ queryKey: ["mobile", "admin-payment-analytics", range], queryFn: () => getApi<unknown>(`/admin/reports/payments?${range}`) });
  const error = revenue.error || orders.error || customers.error || kitchens.error || payments.error;
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Platform reports</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.meta}>Current month · {start} to {end}</Text>
        {[revenue, orders, customers, kitchens, payments].some((q) => q.isLoading) ? <ActivityIndicator color="#EA580C" /> : null}
        {error ? <Text style={styles.error}>{getApiErrorMessage(error)}</Text> : null}
        <Report title="Revenue" data={revenue.data} /><Report title="Orders" data={orders.data} /><Report title="Customers" data={customers.data} /><Report title="Kitchen performance" data={kitchens.data} /><Report title="Payments" data={payments.data} />
      </ScrollView>
    </SafeAreaView>
  );
}
function Report({ title, data }: { title: string; data: unknown }) { return <View style={styles.card}><Text style={styles.name}>{title}</Text><Text style={styles.data}>{data ? JSON.stringify(data, null, 2) : "No data available."}</Text></View>; }
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, gap: 11 },
  meta: { color: "#64748B", fontSize: 10 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  data: { color: "#334155", fontSize: 10, lineHeight: 16, marginTop: 8 },
  error: { color: "#B91C1C", fontSize: 12 },
});