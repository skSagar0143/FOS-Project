import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
interface Refund { id: number; paymentId: number; orderNumber: string; customerName: string; amount: number; currency: string; refundStatus: string; reason?: string; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
export default function AdminRefundsScreen() {
  const query = useQuery({ queryKey: ["mobile", "admin-refunds"], queryFn: () => getApi<Page<Refund>>("/admin/refunds?page=0&size=50") });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Refunds</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.count}>{query.data?.totalElements || 0} refunds</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((refund) => <View key={refund.id} style={styles.card}><View style={styles.row}><Text style={styles.name}>{refund.orderNumber}</Text><Text style={styles.status}>{refund.refundStatus}</Text></View><Text style={styles.meta}>{refund.customerName} · {refund.reason || "No reason supplied"}</Text><View style={styles.row}><Text style={styles.meta}>{new Date(refund.createdAt).toLocaleString("en-IN")}</Text><Text style={styles.amount}>{refund.currency || "INR"} {Number(refund.amount).toFixed(2)}</Text></View></View>)}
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
  count: { color: "#64748B", fontSize: 11 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 5 },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  status: { color: "#C2410C", fontSize: 9, fontWeight: "900", backgroundColor: "#FFF7ED", padding: 6, borderRadius: 7 },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  amount: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  error: { color: "#B91C1C", fontSize: 12 },
});