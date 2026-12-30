import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, putApi } from "@/services/api";
interface Settings { customerRegistrationEnabled: boolean; supportTicketsEnabled: boolean; supportContactEmail: string; supportResponseSlaHours: number; }
export default function AdminSettingsScreen() {
  const client = useQueryClient();
  const [settings, setSettings] = useState<Settings>({ customerRegistrationEnabled: true, supportTicketsEnabled: true, supportContactEmail: "", supportResponseSlaHours: 24 });
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["mobile", "admin-platform-settings"], queryFn: () => getApi<Settings>("/admin/platform-settings") });
  useEffect(() => { if (query.data) setSettings(query.data); }, [query.data]);
  const save = useMutation({
    mutationFn: () => putApi<Settings, Settings>("/admin/platform-settings", settings),
    onSuccess: async (data) => { setSettings(data); setMessage("Platform settings saved."); await client.invalidateQueries({ queryKey: ["mobile", "admin-platform-settings"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Platform settings</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        <Toggle label="Customer registration enabled" value={settings.customerRegistrationEnabled} onChange={(v) => setSettings((s) => ({ ...s, customerRegistrationEnabled: v }))} />
        <Toggle label="Support tickets enabled" value={settings.supportTicketsEnabled} onChange={(v) => setSettings((s) => ({ ...s, supportTicketsEnabled: v }))} />
        <View style={styles.card}><Text style={styles.label}>Support contact email</Text><TextInput value={settings.supportContactEmail} onChangeText={(v) => setSettings((s) => ({ ...s, supportContactEmail: v }))} autoCapitalize="none" keyboardType="email-address" placeholder="support@example.com" placeholderTextColor="#94A3B8" style={styles.input} /><Text style={styles.label}>Support response SLA (hours)</Text><TextInput value={String(settings.supportResponseSlaHours)} onChangeText={(v) => setSettings((s) => ({ ...s, supportResponseSlaHours: Number(v) || 1 }))} keyboardType="number-pad" style={styles.input} /></View>
        <Pressable disabled={save.isPending} onPress={() => save.mutate()} style={styles.primary}>{save.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Save settings</Text>}</Pressable>
        {!!message && <Text style={styles.message}>{message}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) { return <View style={styles.card}><Text style={styles.toggleLabel}>{label}</Text><Switch value={value} onValueChange={onChange} trackColor={{ true: "#EA580C" }} /></View>; }
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 19, fontWeight: "900" },
  content: { padding: 18, gap: 10 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 15, borderWidth: 1, borderColor: "#E2E8F0", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toggleLabel: { color: "#0F172A", fontSize: 12, fontWeight: "800", flex: 1 },
  label: { color: "#334155", fontSize: 11, fontWeight: "800", marginBottom: 6 },
  input: { height: 44, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 12, color: "#0F172A", backgroundColor: "#F8FAFC", marginBottom: 12 },
  primary: { height: 48, borderRadius: 11, backgroundColor: "#EA580C", alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontWeight: "900" },
  message: { color: "#C2410C", fontSize: 11 },
  error: { color: "#B91C1C", fontSize: 12 },
});