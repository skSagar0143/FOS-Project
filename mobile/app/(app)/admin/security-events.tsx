import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
interface Event { id: number; userName?: string; userEmail?: string; eventType: string; description: string; ipAddress?: string; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
interface Overview { [key: string]: unknown; }
export default function AdminSecurityScreen() {
  const overview = useQuery({ queryKey: ["mobile", "security-overview"], queryFn: () => getApi<Overview>("/admin/security-events/overview") });
  const events = useQuery({ queryKey: ["mobile", "security-events"], queryFn: () => getApi<Page<Event>>("/admin/security-events?page=0&size=50") });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Security events</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {overview.isLoading || events.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {(overview.error || events.error) ? <Text style={styles.error}>{getApiErrorMessage(overview.error || events.error)}</Text> : null}
        <View style={styles.card}><Text style={styles.name}>Security overview</Text><Text style={styles.data}>{overview.data ? JSON.stringify(overview.data, null, 2) : "No overview available."}</Text></View>
        <Text style={styles.section}>Recent events ({events.data?.totalElements || 0})</Text>
        {events.data?.content.map((item) => <View key={item.id} style={styles.card}><Text style={styles.name}>{item.eventType}</Text><Text style={styles.meta}>{item.userName || "Unknown user"} · {item.userEmail || "No email"}</Text><Text style={styles.body}>{item.description}</Text><Text style={styles.meta}>{new Date(item.createdAt).toLocaleString("en-IN")} · {item.ipAddress || "IP unavailable"}</Text></View>)}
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
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  data: { color: "#334155", fontSize: 10, lineHeight: 16, marginTop: 8 },
  section: { color: "#0F172A", fontSize: 16, fontWeight: "900" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  body: { color: "#334155", fontSize: 11, lineHeight: 17, marginTop: 6 },
  error: { color: "#B91C1C", fontSize: 12 },
});