import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiClient, getApi, getApiErrorMessage } from "@/services/api";
interface Refund { id: number; paymentId: number; orderNumber: string; customerName: string; amount: number; currency: string; refundStatus: string; reason?: string; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
export default function AdminRefundsScreen() {
  const client = useQueryClient();
  const [reason, setReason] = useState("");
  const query = useQuery({ queryKey: ["mobile", "admin-refunds"], queryFn: () => getApi<Page<Refund>>("/admin/refunds?page=0&size=50") });
  const execute = useMutation({
    mutationFn: async (refund: Refund) => apiClient.post(`/admin/refunds/payments/${refund.paymentId}`, {
      amount: refund.amount,
      reason: reason.trim() || refund.reason || "Refund processed by platform administrator",
    }, { headers: { "Idempotency-Key": `ts-kitchen-${refund.paymentId}-${Date.now()}` } }),
    onSuccess: async () => { setReason(""); await client.invalidateQueries({ queryKey: ["mobile", "admin-refunds"] }); },
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Refunds</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.count}>{query.data?.totalElements || 0} refunds</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        <TextInput value={reason} onChangeText={setReason} placeholder="Optional refund processing reason" placeholderTextColor="#94A3B8" style={styles.input} />
        {query.data?.content.map((refund) => <View key={refund.id} style={styles.card}><View style={styles.row}><Text style={styles.name}>{refund.orderNumber}</Text><Text style={styles.status}>{refund.refundStatus}</Text></View><Text style={styles.meta}>{refund.customerName} · {refund.reason || "No reason supplied"}</Text><View style={styles.row}><Text style={styles.meta}>{new Date(refund.createdAt).toLocaleString("en-IN")}</Text><Text style={styles.amount}>{refund.currency || "INR"} {Number(refund.amount).toFixed(2)}</Text></View>{refund.refundStatus === "PENDING" ? <Pressable disabled={execute.isPending} onPress={() => execute.mutate(refund)} style={styles.action}><Text style={styles.actionText}>Process full refund</Text></Pressable> : null}</View>)}
        {!!execute.error && <Text style={styles.error}>{getApiErrorMessage(execute.error)}</Text>}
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
  input: { height: 44, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 12, color: "#0F172A", backgroundColor: "#FFFFFF" },
  action: { backgroundColor: "#EA580C", borderRadius: 9, padding: 10, alignSelf: "flex-start", marginTop: 10 },
  actionText: { color: "#FFFFFF", fontWeight: "900", fontSize: 10 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 5 },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  status: { color: "#C2410C", fontSize: 9, fontWeight: "900", backgroundColor: "#FFF7ED", padding: 6, borderRadius: 7 },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  amount: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  error: { color: "#B91C1C", fontSize: 12 },
});