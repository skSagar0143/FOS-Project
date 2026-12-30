import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";

interface Kitchen { id: number; }
interface Revenue { [key: string]: unknown; }
export default function KitchenReportsScreen() {
  const today = new Date();
  const end = today.toISOString().slice(0, 10);
  const startDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchenId = kitchens.data?.[0]?.id;
  const revenue = useQuery({ queryKey: ["mobile", "kitchen-revenue", kitchenId, startDate, end], queryFn: () => getApi<Revenue>(`/kitchen/reports/revenue?kitchenId=${kitchenId}&startDate=${startDate}&endDate=${end}&groupBy=DAILY`), enabled: Boolean(kitchenId) });
  const orders = useQuery({ queryKey: ["mobile", "kitchen-report-orders", kitchenId, startDate, end], queryFn: () => getApi<Record<string, unknown>>(`/kitchen/reports/orders?kitchenId=${kitchenId}&startDate=${startDate}&endDate=${end}`), enabled: Boolean(kitchenId) });
  const best = useQuery({ queryKey: ["mobile", "kitchen-best-sellers", kitchenId, startDate, end], queryFn: () => getApi<Record<string, unknown>[]>(`/kitchen/reports/best-selling-foods?kitchenId=${kitchenId}&startDate=${startDate}&endDate=${end}&limit=10`), enabled: Boolean(kitchenId) });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Kitchen reports</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.muted}>Current month · {startDate} to {end}</Text>
        {(revenue.isLoading || orders.isLoading || best.isLoading) ? <ActivityIndicator color="#EA580C" size="large" /> : null}
        {(revenue.error || orders.error || best.error) ? <Text style={styles.error}>{getApiErrorMessage(revenue.error || orders.error || best.error)}</Text> : null}
        <DataCard title="Revenue report" value={revenue.data} />
        <DataCard title="Order statistics" value={orders.data} />
        <DataCard title="Best-selling foods" value={best.data} />
      </ScrollView>
    </SafeAreaView>
  );
}
function DataCard({ title, value }: { title: string; value?: unknown }) {
  return <View style={styles.card}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.data}>{value ? JSON.stringify(value, null, 2) : "No report data available."}</Text></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 12 },
  muted: { color: "#64748B", fontSize: 11, marginBottom: 5 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 15, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  cardTitle: { color: "#0F172A", fontWeight: "900", fontSize: 14 },
  data: { color: "#334155", fontSize: 10, lineHeight: 16, marginTop: 10 },
  error: { color: "#B91C1C", fontSize: 12 },
});