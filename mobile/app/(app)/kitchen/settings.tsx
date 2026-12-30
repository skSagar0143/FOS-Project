import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, putApi } from "@/services/api";

interface Kitchen { id: number; }
interface Hours { id?: number; dayOfWeek: string; opensAt?: string; closesAt?: string; closed: boolean; }
interface HoursPayload { operatingHours: Hours[]; }
const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

export default function KitchenSettingsScreen() {
  const client = useQueryClient();
  const [hours, setHours] = useState<Hours[]>([]);
  const [message, setMessage] = useState("");
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchenId = kitchens.data?.[0]?.id;
  const hoursQuery = useQuery({
    queryKey: ["mobile", "kitchen-hours", kitchenId],
    queryFn: async () => {
      const data = await getApi<Hours[]>(`/kitchen/${kitchenId}/operations/hours`);
      setHours(data);
      return data;
    },
    enabled: Boolean(kitchenId),
  });
  const save = useMutation({
    mutationFn: () => putApi<Hours[], HoursPayload>(`/kitchen/${kitchenId}/operations/hours`, { operatingHours: hours }),
    onSuccess: async () => { setMessage("Operating hours saved."); await client.invalidateQueries({ queryKey: ["mobile", "kitchen-hours", kitchenId] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  function update(index: number, patch: Partial<Hours>) {
    setHours((current) => current.map((day, i) => i === index ? { ...day, ...patch } : day));
  }
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Operating hours</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.muted}>Set the weekly hours when customers can place orders.</Text>
        {hoursQuery.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {hoursQuery.error ? <Text style={styles.error}>{getApiErrorMessage(hoursQuery.error)}</Text> : null}
        {hours.map((day, index) => <View key={day.dayOfWeek} style={styles.card}>
          <View style={styles.row}><Text style={styles.day}>{day.dayOfWeek}</Text><View style={styles.switchRow}><Text style={styles.closed}>{day.closed ? "Closed" : "Open"}</Text><Switch value={day.closed} onValueChange={(closed) => update(index, { closed })} trackColor={{ true: "#DC2626" }} /></View></View>
          {!day.closed ? <View style={styles.times}><TimeField label="Opens" value={day.opensAt || ""} onChangeText={(opensAt) => update(index, { opensAt })} /><TimeField label="Closes" value={day.closesAt || ""} onChangeText={(closesAt) => update(index, { closesAt })} /></View> : null}
        </View>)}
        <Pressable disabled={save.isPending || hours.length !== 7} onPress={() => save.mutate()} style={styles.primary}>{save.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Save operating hours</Text>}</Pressable>
        {!!message && <Text style={styles.message}>{message}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
function TimeField({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  return <View style={{ flex: 1 }}><Text style={styles.label}>{label} (HH:mm)</Text><TextInput value={value.slice(0, 5)} onChangeText={onChangeText} placeholder="09:00" placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 19, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 10 },
  muted: { color: "#64748B", fontSize: 11, marginBottom: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  day: { color: "#0F172A", fontSize: 12, fontWeight: "900" },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  closed: { color: "#64748B", fontSize: 10 },
  times: { flexDirection: "row", gap: 10, marginTop: 10 },
  label: { color: "#64748B", fontSize: 10, fontWeight: "800", marginBottom: 5 },
  input: { height: 40, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 9, paddingHorizontal: 10, color: "#0F172A", backgroundColor: "#F8FAFC" },
  primary: { backgroundColor: "#EA580C", borderRadius: 12, height: 48, alignItems: "center", justifyContent: "center", marginTop: 10 },
  primaryText: { color: "#FFFFFF", fontWeight: "900" },
  message: { color: "#C2410C", fontSize: 11 },
  error: { color: "#B91C1C", fontSize: 12 },
});