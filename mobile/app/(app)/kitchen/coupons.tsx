import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi, postApi } from "@/services/api";

interface Coupon { id: number; code: string; description?: string; discountType: "PERCENTAGE" | "FIXED_AMOUNT"; discountValue: number; minimumOrderAmount: number; maximumDiscountAmount?: number; startsAt: string; endsAt: string; usageLimit?: number; usagePerCustomer: number; usageCount: number; active: boolean; }
interface Payload { code: string; description: string; discountType: "PERCENTAGE" | "FIXED_AMOUNT"; discountValue: number; minimumOrderAmount: number; maximumDiscountAmount?: number; startsAt: string; endsAt: string; usageLimit?: number; usagePerCustomer: number; }

export default function KitchenCouponsScreen() {
  const client = useQueryClient();
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<Payload["discountType"]>("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minimumOrderAmount, setMinimumOrderAmount] = useState("0");
  const [maximumDiscountAmount, setMaximumDiscountAmount] = useState("");
  const [startsAt, setStartsAt] = useState(new Date().toISOString().slice(0, 19));
  const [endsAt, setEndsAt] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 19));
  const [usageLimit, setUsageLimit] = useState("");
  const [usagePerCustomer, setUsagePerCustomer] = useState("1");
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["mobile", "kitchen-coupons"], queryFn: () => getApi<Coupon[]>("/coupons/my") });
  const create = useMutation({
    mutationFn: (payload: Payload) => postApi<Coupon, Payload>("/coupons", payload),
    onSuccess: async () => { setCode(""); setDescription(""); setMessage("Coupon created."); await client.invalidateQueries({ queryKey: ["mobile", "kitchen-coupons"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const deactivate = useMutation({
    mutationFn: (id: number) => patchApi<void>(`/coupons/${id}/deactivate`),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "kitchen-coupons"] }),
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  function submit() {
    if (!code.trim() || Number(discountValue) <= 0 || Number(minimumOrderAmount) < 0 || Number(usagePerCustomer) < 1 || new Date(endsAt) <= new Date(startsAt)) {
      setMessage("Enter valid coupon details and ensure the end date is after the start date.");
      return;
    }
    create.mutate({
      code: code.trim().toUpperCase(), description: description.trim(), discountType,
      discountValue: Number(discountValue), minimumOrderAmount: Number(minimumOrderAmount),
      maximumDiscountAmount: maximumDiscountAmount ? Number(maximumDiscountAmount) : undefined,
      startsAt, endsAt, usageLimit: usageLimit ? Number(usageLimit) : undefined, usagePerCustomer: Number(usagePerCustomer),
    });
  }
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Coupons & offers</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.form}>
          <Text style={styles.section}>Create coupon</Text>
          <Field label="Coupon code" value={code} onChangeText={(v) => setCode(v.toUpperCase())} />
          <Field label="Description" value={description} onChangeText={setDescription} />
          <Text style={styles.label}>Discount type</Text>
          <View style={styles.row}><Pressable onPress={() => setDiscountType("PERCENTAGE")} style={[styles.choice, discountType === "PERCENTAGE" && styles.choiceActive]}><Text style={[styles.choiceText, discountType === "PERCENTAGE" && styles.choiceTextActive]}>Percentage</Text></Pressable><Pressable onPress={() => setDiscountType("FIXED_AMOUNT")} style={[styles.choice, discountType === "FIXED_AMOUNT" && styles.choiceActive]}><Text style={[styles.choiceText, discountType === "FIXED_AMOUNT" && styles.choiceTextActive]}>Fixed amount</Text></Pressable></View>
          <Field label={discountType === "PERCENTAGE" ? "Discount percent" : "Discount amount (₹)"} value={discountValue} onChangeText={setDiscountValue} keyboardType="decimal-pad" />
          <Field label="Minimum order amount (₹)" value={minimumOrderAmount} onChangeText={setMinimumOrderAmount} keyboardType="decimal-pad" />
          {discountType === "PERCENTAGE" ? <Field label="Maximum discount amount (₹, optional)" value={maximumDiscountAmount} onChangeText={setMaximumDiscountAmount} keyboardType="decimal-pad" /> : null}
          <Field label="Starts at (YYYY-MM-DDTHH:mm:ss)" value={startsAt} onChangeText={setStartsAt} />
          <Field label="Ends at (YYYY-MM-DDTHH:mm:ss)" value={endsAt} onChangeText={setEndsAt} />
          <Field label="Total usage limit (optional)" value={usageLimit} onChangeText={setUsageLimit} keyboardType="number-pad" />
          <Field label="Usage per customer" value={usagePerCustomer} onChangeText={setUsagePerCustomer} keyboardType="number-pad" />
          <Pressable disabled={create.isPending} onPress={submit} style={styles.primary}>{create.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Create coupon</Text>}</Pressable>
          {!!message && <Text style={styles.message}>{message}</Text>}
        </View>
        <Text style={styles.section}>Your coupons</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.map((coupon) => <View key={coupon.id} style={styles.card}>
          <View style={styles.row}><Text style={styles.name}>{coupon.code}</Text><Text style={[styles.status, !coupon.active && styles.inactive]}>{coupon.active ? "ACTIVE" : "INACTIVE"}</Text></View>
          <Text style={styles.meta}>{coupon.discountType === "PERCENTAGE" ? `${coupon.discountValue}% off` : `₹${coupon.discountValue} off`} · Min order ₹{coupon.minimumOrderAmount}</Text>
          <Text style={styles.meta}>Used {coupon.usageCount} times · Valid until {new Date(coupon.endsAt).toLocaleString("en-IN")}</Text>
          {coupon.active ? <Pressable onPress={() => deactivate.mutate(coupon.id)} style={styles.secondary}><Text style={styles.secondaryText}>Deactivate coupon</Text></Pressable> : null}
        </View>)}
      </ScrollView>
    </SafeAreaView>
  );
}
function Field({ label, value, onChangeText, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; keyboardType?: "default" | "decimal-pad" | "number-pad" }) {
  return <View style={{ marginTop: 8 }}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} keyboardType={keyboardType || "default"} autoCapitalize="none" placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 19, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 12 },
  form: { backgroundColor: "#FFFFFF", borderRadius: 15, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 16, fontWeight: "900" },
  label: { color: "#334155", fontSize: 10, fontWeight: "800", marginTop: 8, marginBottom: 5 },
  input: { height: 42, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 9, paddingHorizontal: 10, color: "#0F172A", backgroundColor: "#F8FAFC", fontSize: 11 },
  row: { flexDirection: "row", gap: 8, marginTop: 4 },
  choice: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 9, backgroundColor: "#F1F5F9" },
  choiceActive: { backgroundColor: "#EA580C" },
  choiceText: { color: "#475569", fontSize: 10, fontWeight: "800" },
  choiceTextActive: { color: "#FFFFFF" },
  primary: { backgroundColor: "#EA580C", borderRadius: 11, height: 46, alignItems: "center", justifyContent: "center", marginTop: 13 },
  primaryText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  message: { color: "#C2410C", fontSize: 10, marginTop: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  status: { color: "#15803D", fontSize: 9, fontWeight: "900" },
  inactive: { color: "#64748B" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  secondary: { backgroundColor: "#FFF7ED", borderRadius: 9, padding: 10, alignSelf: "flex-start", marginTop: 10 },
  secondaryText: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});