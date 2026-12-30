import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi } from "@/services/api";

interface Kitchen { id: number; }
interface Driver { id: number; fullName: string; phone?: string; available: boolean; }
interface ReadyOrder { id: number; orderNumber: string; status: string; totalAmount: number; }
interface Assignment { id: number; orderNumber: string; assignmentStatus: string; deliveryPersonName: string; }
export default function KitchenDeliveriesScreen() {
  const client = useQueryClient();
  const [selectedOrder, setSelectedOrder] = useState<number | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchenId = kitchens.data?.[0]?.id;
  const drivers = useQuery({ queryKey: ["mobile", "kitchen-drivers", kitchenId], queryFn: () => getApi<Driver[]>(`/kitchen/${kitchenId}/delivery-people`), enabled: Boolean(kitchenId) });
  const ready = useQuery({ queryKey: ["mobile", "ready-orders", kitchenId], queryFn: () => getApi<ReadyOrder[]>(`/kitchen/orders?kitchenId=${kitchenId}&status=READY_FOR_PICKUP`), enabled: Boolean(kitchenId) });
  const assignments = useQuery({ queryKey: ["mobile", "kitchen-deliveries", kitchenId], queryFn: () => getApi<Assignment[]>(`/kitchen/${kitchenId}/deliveries`), enabled: Boolean(kitchenId) });
  const assign = useMutation({
    mutationFn: () => postApi<Assignment, { deliveryPersonId: number }>(`/kitchen/orders/${selectedOrder}/assign-delivery?kitchenId=${kitchenId}`, { deliveryPersonId: selectedDriver! }),
    onSuccess: async () => { setMessage("Delivery partner assigned."); setSelectedOrder(null); setSelectedDriver(null); await Promise.all([ready.refetch(), assignments.refetch()]); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Delivery management</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>Ready orders</Text>
        {ready.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {ready.data?.map((order) => <Pressable key={order.id} onPress={() => setSelectedOrder(order.id)} style={[styles.option, selectedOrder === order.id && styles.selected]}><Text style={styles.name}>{order.orderNumber}</Text><Text style={styles.muted}>₹{Number(order.totalAmount).toFixed(2)} · {order.status}</Text></Pressable>)}
        <Text style={styles.section}>Available delivery people</Text>
        {drivers.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {drivers.data?.filter((driver) => driver.available).map((driver) => <Pressable key={driver.id} onPress={() => setSelectedDriver(driver.id)} style={[styles.option, selectedDriver === driver.id && styles.selected]}><Text style={styles.name}>{driver.fullName}</Text><Text style={styles.muted}>{driver.phone || "No phone"} · Available</Text></Pressable>)}
        <Pressable disabled={!selectedOrder || !selectedDriver || assign.isPending} onPress={() => assign.mutate()} style={styles.primary}>{assign.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Assign selected delivery person</Text>}</Pressable>
        {!!message && <Text style={styles.message}>{message}</Text>}
        <Text style={styles.section}>Recent assignments</Text>
        {assignments.data?.map((item) => <View key={item.id} style={styles.card}><Text style={styles.name}>{item.orderNumber}</Text><Text style={styles.muted}>{item.deliveryPersonName} · {item.assignmentStatus}</Text></View>)}
        {(ready.error || drivers.error || assignments.error) ? <Text style={styles.error}>{getApiErrorMessage(ready.error || drivers.error || assignments.error)}</Text> : null}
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
  content: { padding: 18, paddingBottom: 42, gap: 10 },
  section: { color: "#0F172A", fontSize: 17, fontWeight: "900", marginTop: 9 },
  option: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 13, padding: 13 },
  selected: { borderColor: "#EA580C", borderWidth: 2, backgroundColor: "#FFF7ED" },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  muted: { color: "#64748B", fontSize: 10, marginTop: 5 },
  primary: { backgroundColor: "#EA580C", borderRadius: 12, height: 48, alignItems: "center", justifyContent: "center", marginTop: 10 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  message: { color: "#C2410C", fontSize: 11, marginTop: 7 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 13, padding: 13, borderWidth: 1, borderColor: "#E2E8F0" },
  error: { color: "#B91C1C", fontSize: 12 },
});