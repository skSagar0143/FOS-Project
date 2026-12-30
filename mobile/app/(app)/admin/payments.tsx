import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiClient, getApi, getApiErrorMessage } from "@/services/api";
interface Payment { id: number; orderNumber: string; customerName: string; paymentMethod: string; paymentStatus: string; amount: number; currency: string; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
export default function AdminPaymentsScreen() {
  const client = useQueryClient();
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const query = useQuery({ queryKey: ["mobile", "admin-payments"], queryFn: () => getApi<Page<Payment>>("/admin/payments?page=0&size=50") });
  const refund = useMutation({
    mutationFn: async (payment: Payment) => apiClient.post(`/admin/refunds/payments/${payment.id}`, {
      ...(refundAmount.trim() ? { amount: Number(refundAmount) } : {}),
      reason: refundReason.trim() || "Refund initiated by platform administrator",
    }, { headers: { "Idempotency-Key": `ts-kitchen-payment-${payment.id}-${Date.now()}` } }),
    onSuccess: async () => {
      setRefundAmount(""); setRefundReason("");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["mobile", "admin-payments"] }),
        client.invalidateQueries({ queryKey: ["mobile", "admin-refunds"] }),
      ]);
    },
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Payments</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.count}>{query.data?.totalElements || 0} payments</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        <View style={styles.refundForm}><Text style={styles.formTitle}>Refund options for paid Razorpay payments</Text><TextInput value={refundAmount} onChangeText={setRefundAmount} keyboardType="decimal-pad" placeholder="Amount in ₹ (blank = remaining full amount)" placeholderTextColor="#94A3B8" style={styles.input} /><TextInput value={refundReason} onChangeText={setRefundReason} placeholder="Refund reason" placeholderTextColor="#94A3B8" style={styles.input} /></View>
        {query.data?.content.map((payment) => <View key={payment.id} style={styles.card}><View style={styles.row}><Text style={styles.name}>{payment.orderNumber}</Text><Text style={styles.status}>{payment.paymentStatus}</Text></View><Text style={styles.meta}>{payment.customerName} · {payment.paymentMethod}</Text><View style={styles.row}><Text style={styles.meta}>{new Date(payment.createdAt).toLocaleString("en-IN")}</Text><Text style={styles.amount}>{payment.currency || "INR"} {Number(payment.amount).toFixed(2)}</Text></View>{payment.paymentMethod === "ONLINE" && ["PAID", "PARTIALLY_REFUNDED"].includes(payment.paymentStatus) ? <Pressable disabled={refund.isPending || ((Boolean(refundAmount.trim()) && Number(refundAmount) <= 0))} onPress={() => refund.mutate(payment)} style={styles.action}><Text style={styles.actionText}>Initiate refund</Text></Pressable> : null}</View>)}
        {!!refund.error && <Text style={styles.error}>{getApiErrorMessage(refund.error)}</Text>}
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
  refundForm: { backgroundColor: "#FFF7ED", borderRadius: 13, padding: 12, gap: 8 },
  formTitle: { color: "#9A3412", fontSize: 11, fontWeight: "900" },
  input: { height: 42, borderWidth: 1, borderColor: "#FED7AA", borderRadius: 9, paddingHorizontal: 10, color: "#0F172A", backgroundColor: "#FFFFFF", fontSize: 10 },
  action: { backgroundColor: "#EA580C", borderRadius: 9, padding: 10, alignSelf: "flex-start", marginTop: 10 },
  actionText: { color: "#FFFFFF", fontSize: 10, fontWeight: "900" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 5 },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  status: { color: "#C2410C", fontSize: 9, fontWeight: "900", backgroundColor: "#FFF7ED", padding: 6, borderRadius: 7 },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  amount: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  error: { color: "#B91C1C", fontSize: 12 },
});