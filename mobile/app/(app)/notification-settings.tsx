import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi } from "@/services/api";
interface Preferences { inAppEnabled: boolean; emailEnabled: boolean; smsEnabled: boolean; pushEnabled: boolean; }
const labels: { key: keyof Preferences; title: string; description: string }[] = [
  { key: "inAppEnabled", title: "In-app notifications", description: "Show order and account updates inside TS Kitchen." },
  { key: "pushEnabled", title: "Push notifications", description: "Receive updates on this device." },
  { key: "emailEnabled", title: "Email notifications", description: "Receive updates by email." },
  { key: "smsEnabled", title: "SMS notifications", description: "Receive updates by text message." },
];
export default function NotificationSettingsScreen() {
  const client = useQueryClient();
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["mobile", "notification-preferences"], queryFn: () => getApi<Preferences>("/notifications/preferences") });
  const update = useMutation({
    mutationFn: (next: Preferences) => patchApi<Preferences, Preferences>("/notifications/preferences", next),
    onSuccess: async (data) => { client.setQueryData(["mobile", "notification-preferences"], data); setMessage("Notification preferences saved."); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Notification settings</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data && labels.map((item) => <View key={item.key} style={styles.card}><View style={{ flex: 1 }}><Text style={styles.name}>{item.title}</Text><Text style={styles.meta}>{item.description}</Text></View><Switch value={query.data[item.key]} onValueChange={(value) => update.mutate({ ...query.data!, [item.key]: value })} trackColor={{ true: "#EA580C" }} /></View>)}
        {update.isPending ? <ActivityIndicator color="#EA580C" /> : null}
        {!!message && <Text style={styles.message}>{message}</Text>}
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
  content: { padding: 18, gap: 10 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  meta: { color: "#64748B", fontSize: 10, lineHeight: 15, marginTop: 5 },
  message: { color: "#C2410C", fontSize: 11 },
  error: { color: "#B91C1C", fontSize: 12 },
});