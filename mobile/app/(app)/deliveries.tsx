import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi } from "@/services/api";

interface Assignment { id: number; orderNumber: string; customerName: string; deliveryAddress: string; assignmentStatus: string; orderStatus: string; totalAmount: number; paymentMethod: string; paymentStatus: string; }
interface Availability { available: boolean; }

export default function DeliveryAssignmentsScreen() {
  const queryClient = useQueryClient();
  const availability = useQuery({ queryKey: ["mobile", "delivery-availability"], queryFn: () => getApi<Availability>("/delivery/assignments/availability") });
  const assignments = useQuery({ queryKey: ["mobile", "delivery-all"], queryFn: () => getApi<Assignment[]>("/delivery/assignments") });
  const toggle = useMutation({
    mutationFn: (available: boolean) => patchApi<Availability, { available: boolean }>("/delivery/assignments/availability", { available }),
    onSuccess: (value) => queryClient.setQueryData(["mobile", "delivery-availability"], value),
  });
  const active = (assignments.data || []).filter((item) => !["DELIVERED", "REJECTED"].includes(item.assignmentStatus));

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Delivery assignments</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.availability}>
          <View style={{ flex: 1 }}><Text style={styles.availabilityTitle}>Delivery availability</Text><Text style={styles.muted}>{availability.data?.available ? "You are online and can receive assignments." : "You are offline and won't receive new assignments."}</Text></View>
          <Pressable disabled={toggle.isPending || availability.isLoading} onPress={() => toggle.mutate(!availability.data?.available)} style={[styles.toggle, availability.data?.available && styles.toggleOn]}><Text style={styles.toggleText}>{toggle.isPending ? "…" : availability.data?.available ? "Online" : "Offline"}</Text></Pressable>
        </View>
        {!!toggle.error && <Text style={styles.error}>{getApiErrorMessage(toggle.error)}</Text>}
        <Text style={styles.section}>Assignments ({active.length})</Text>
        {assignments.isLoading ? <ActivityIndicator color="#EA580C" size="large" /> : null}
        {assignments.error ? <View style={styles.card}><Text style={styles.error}>{getApiErrorMessage(assignments.error)}</Text><Pressable onPress={() => void assignments.refetch()}><Text style={styles.action}>Try again</Text></Pressable></View> : null}
        {active.length === 0 && !assignments.isLoading ? <View style={styles.card}><Text style={styles.cardTitle}>No active assignments</Text><Text style={styles.muted}>New delivery requests will appear here.</Text></View> : null}
        {active.map((item) => (
          <Pressable key={item.id} onPress={() => router.push({ pathname: "/delivery/[id]", params: { id: String(item.id) } })} style={styles.card}>
            <View style={styles.row}><Text style={styles.cardTitle}>{item.orderNumber}</Text><Text style={styles.status}>{item.assignmentStatus.replaceAll("_", " ")}</Text></View>
            <Text style={styles.muted}>Customer: {item.customerName}</Text>
            <Text style={styles.muted}>{item.deliveryAddress}</Text>
            <View style={styles.row}><Text style={styles.amount}>₹{Number(item.totalAmount).toFixed(2)}</Text><Text style={styles.action}>Open assignment →</Text></View>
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
  title: { color: "#0F172A", fontSize: 18, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 12 },
  availability: { backgroundColor: "#111827", borderRadius: 17, padding: 17, flexDirection: "row", alignItems: "center", gap: 12 },
  availabilityTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  muted: { color: "#64748B", fontSize: 11, lineHeight: 17, marginTop: 5 },
  toggle: { backgroundColor: "#475569", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  toggleOn: { backgroundColor: "#16A34A" },
  toggleText: { color: "#FFFFFF", fontWeight: "900", fontSize: 11 },
  section: { color: "#0F172A", fontSize: 18, fontWeight: "900", marginTop: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 6 },
  cardTitle: { color: "#0F172A", fontWeight: "900", fontSize: 14 },
  status: { color: "#C2410C", backgroundColor: "#FFF7ED", paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, fontSize: 9, fontWeight: "900" },
  amount: { color: "#0F172A", fontWeight: "900", marginTop: 9 },
  action: { color: "#C2410C", fontWeight: "900", fontSize: 11, marginTop: 9 },
  error: { color: "#B91C1C", fontSize: 12 },
});