import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { deleteApi, getApi, getApiErrorMessage, postApi, putApi } from "@/services/api";

interface Kitchen { id: number; }
interface Hours { id?: number; dayOfWeek: string; opensAt?: string; closesAt?: string; closed: boolean; }
interface HoursPayload { operatingHours: Hours[]; }
interface Closure { id: number; startsAt: string; endsAt: string; reason?: string; }
const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

export default function KitchenSettingsScreen() {
  const client = useQueryClient();
  const [hours, setHours] = useState<Hours[]>([]);
  const [message, setMessage] = useState("");
  const [closureStart, setClosureStart] = useState(toLocalDateTime(new Date(Date.now() + 86400000)));
  const [closureEnd, setClosureEnd] = useState(toLocalDateTime(new Date(Date.now() + 2 * 86400000)));
  const [closureReason, setClosureReason] = useState("");
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchenId = kitchens.data?.[0]?.id;
  const hoursQuery = useQuery({
    queryKey: ["mobile", "kitchen-hours", kitchenId],
    queryFn: async () => {
      return getApi<Hours[]>(`/kitchen/${kitchenId}/operations/hours`);
    },
    enabled: Boolean(kitchenId),
  });
  useEffect(() => {
    if (!hoursQuery.data) return;
    if (hoursQuery.data.length === 7) {
      setHours(hoursQuery.data);
      return;
    }
    if (hoursQuery.data.length === 0) {
      // Suggested editable defaults only; nothing is sent to the backend until Save is pressed.
      setHours(days.map((dayOfWeek) => ({
        dayOfWeek,
        opensAt: "09:00",
        closesAt: "21:00",
        closed: false,
      })));
      setMessage("Suggested hours loaded (09:00–21:00 daily). Review and edit them before saving.");
      return;
    }
    setHours(hoursQuery.data);
    setMessage("The backend returned an incomplete weekly schedule. Please contact support before saving.");
  }, [hoursQuery.data]);
  const closures = useQuery({ queryKey: ["mobile", "kitchen-closures", kitchenId], queryFn: () => getApi<Closure[]>(`/kitchen/${kitchenId}/operations/closures`), enabled: Boolean(kitchenId) });
  const createClosure = useMutation({
    mutationFn: () => postApi<Closure, { startsAt: string; endsAt: string; reason: string }>(`/kitchen/${kitchenId}/operations/closures`, { startsAt: closureStart, endsAt: closureEnd, reason: closureReason.trim() }),
    onSuccess: async () => { setMessage("Temporary closure scheduled."); setClosureReason(""); await client.invalidateQueries({ queryKey: ["mobile", "kitchen-closures", kitchenId] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const cancelClosure = useMutation({
    mutationFn: (id: number) => deleteApi<void>(`/kitchen/${kitchenId}/operations/closures/${id}`),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "kitchen-closures", kitchenId] }),
    onError: (error) => setMessage(getApiErrorMessage(error)),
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
        <Text style={styles.muted}>Set the weekly hours when customers can place orders. Suggested hours are editable and are not saved until you press Save.</Text>
        {hoursQuery.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {hoursQuery.error ? <Text style={styles.error}>{getApiErrorMessage(hoursQuery.error)}</Text> : null}
        {hours.map((day, index) => <View key={day.dayOfWeek} style={styles.card}>
          <View style={styles.row}><Text style={styles.day}>{day.dayOfWeek}</Text><View style={styles.switchRow}><Text style={styles.closed}>{day.closed ? "Closed" : "Open"}</Text><Switch value={day.closed} onValueChange={(closed) => update(index, { closed })} trackColor={{ true: "#DC2626" }} /></View></View>
          {!day.closed ? <View style={styles.times}><TimeField label="Opens" value={day.opensAt || ""} onChangeText={(opensAt) => update(index, { opensAt })} /><TimeField label="Closes" value={day.closesAt || ""} onChangeText={(closesAt) => update(index, { closesAt })} /></View> : null}
        </View>)}
        <Pressable disabled={save.isPending || hours.length !== 7} onPress={() => save.mutate()} style={styles.primary}>{save.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Save operating hours</Text>}</Pressable>
        <View style={styles.card}>
          <Text style={styles.day}>Temporary closures</Text>
          <Text style={styles.muted}>Schedule holidays, maintenance or other planned closures.</Text>
          <DateTimeField label="Starts at (YYYY-MM-DDTHH:mm:ss)" value={closureStart} onChangeText={setClosureStart} />
          <DateTimeField label="Ends at (YYYY-MM-DDTHH:mm:ss)" value={closureEnd} onChangeText={setClosureEnd} />
          <Text style={styles.label}>Reason</Text>
          <TextInput value={closureReason} onChangeText={setClosureReason} placeholder="Holiday / maintenance" placeholderTextColor="#94A3B8" style={styles.input} />
          <Pressable disabled={createClosure.isPending} onPress={() => createClosure.mutate()} style={styles.primary}>{createClosure.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Schedule closure</Text>}</Pressable>
          {closures.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
          {closures.data?.map((closure) => <View key={closure.id} style={styles.closureRow}><View style={{ flex: 1 }}><Text style={styles.day}>{new Date(closure.startsAt).toLocaleString("en-IN")}</Text><Text style={styles.muted}>Until {new Date(closure.endsAt).toLocaleString("en-IN")} · {closure.reason || "No reason"}</Text></View><Pressable onPress={() => cancelClosure.mutate(closure.id)}><Text style={styles.cancel}>Cancel</Text></Pressable></View>)}
        </View>
        {!!message && <Text style={styles.message}>{message}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
function toLocalDateTime(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 19);
}
function DateTimeField({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  return <View style={{ marginTop: 10 }}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder="2026-12-31T09:00:00" placeholderTextColor="#94A3B8" style={styles.input} /></View>;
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
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  day: { color: "#0F172A", fontSize: 12, fontWeight: "900" },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  closed: { color: "#64748B", fontSize: 10 },
  times: { flexDirection: "row", gap: 10, marginTop: 10 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0", marginTop: 8 },
  label: { color: "#334155", fontSize: 10, fontWeight: "800", marginTop: 10, marginBottom: 5 },
  closureRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: "#E2E8F0" },
  cancel: { color: "#B91C1C", fontSize: 10, fontWeight: "900" },
  input: { height: 40, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 9, paddingHorizontal: 10, color: "#0F172A", backgroundColor: "#F8FAFC" },
  primary: { backgroundColor: "#EA580C", borderRadius: 12, height: 48, alignItems: "center", justifyContent: "center", marginTop: 10 },
  primaryText: { color: "#FFFFFF", fontWeight: "900" },
  message: { color: "#C2410C", fontSize: 11 },
  error: { color: "#B91C1C", fontSize: 12 },
});