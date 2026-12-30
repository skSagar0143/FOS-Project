import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
interface Audit { id: number; actorName: string; actorEmail: string; action: string; targetType: string; targetId: number; description: string; ipAddress?: string; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
export default function AdminAuditLogsScreen() {
  const query = useQuery({ queryKey: ["mobile", "admin-audit-logs"], queryFn: () => getApi<Page<Audit>>("/admin/audit-logs?page=0&size=50") });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Audit logs</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.meta}>{query.data?.totalElements || 0} audit records</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((item) => <View key={item.id} style={styles.card}><Text style={styles.name}>{item.action} · {item.targetType} #{item.targetId}</Text><Text style={styles.meta}>{item.actorName} · {item.actorEmail}</Text><Text style={styles.body}>{item.description}</Text><Text style={styles.meta}>{new Date(item.createdAt).toLocaleString("en-IN")} · {item.ipAddress || "IP unavailable"}</Text></View>)}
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
  name: { color: "#0F172A", fontSize: 12, fontWeight: "900" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  body: { color: "#334155", fontSize: 11, lineHeight: 17, marginTop: 7 },
  error: { color: "#B91C1C", fontSize: 12 },
});