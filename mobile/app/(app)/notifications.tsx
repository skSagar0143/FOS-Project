import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi } from "@/services/api";
import { registerNativePushToken } from "@/services/push-notifications";
interface Notification { id: number; title: string; message: string; type: string; referenceType?: string; referenceId?: number; read: boolean; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
interface Preferences { inAppEnabled: boolean; emailEnabled: boolean; smsEnabled: boolean; pushEnabled: boolean; }
export default function NotificationsScreen() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["mobile", "notifications"], queryFn: () => getApi<Page<Notification>>("/notifications?page=0&size=50") });
  const markRead = useMutation({
    mutationFn: (id: number) => patchApi<void>(`/notifications/${id}/read`),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "notifications"] }),
  });
  const markAll = useMutation({
    mutationFn: () => patchApi<void>("/notifications/read-all"),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "notifications"] }),
  });
  const push = useMutation({
    mutationFn: async () => {
      const token = await registerNativePushToken();
      const preferences = await getApi<Preferences>("/notifications/preferences");
      await patchApi<Preferences, Preferences>("/notifications/preferences", { ...preferences, pushEnabled: true });
      return token;
    },
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "notification-preferences"] }),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Notifications</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.pushCard}><View style={{ flex: 1 }}><Text style={styles.pushTitle}>Device notifications</Text><Text style={styles.muted}>Enable push notifications for order and delivery updates.</Text></View><Pressable disabled={push.isPending} onPress={() => push.mutate()} style={styles.pushButton}>{push.isPending ? <ActivityIndicator color="#C2410C" /> : <Text style={styles.pushButtonText}>Enable</Text>}</Pressable></View>
        {!!push.error && <Text style={styles.error}>{getApiErrorMessage(push.error)}</Text>}
        {!!push.data && <Text style={styles.success}>This device is registered for push notifications.</Text>}
        <View style={styles.row}><Text style={styles.section}>Recent updates</Text><Pressable disabled={markAll.isPending} onPress={() => markAll.mutate()}><Text style={styles.action}>Mark all read</Text></Pressable></View>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((item) => <Pressable key={item.id} onPress={() => {
          if (!item.read) markRead.mutate(item.id);
          if (item.referenceType === "ORDER" && item.referenceId) router.push({ pathname: "/order/[id]", params: { id: String(item.referenceId) } });
          else if (item.referenceType === "DELIVERY_ASSIGNMENT" && item.referenceId) router.push({ pathname: "/delivery/[id]", params: { id: String(item.referenceId) } });
          else if (item.referenceType === "KITCHEN_ORDER") router.push("/kitchen/orders");
        }} style={[styles.card, !item.read && styles.unread]}>
          <View style={styles.row}><Text style={styles.name}>{item.title}</Text>{!item.read ? <Text style={styles.unreadTag}>NEW</Text> : null}</View>
          <Text style={styles.message}>{item.message}</Text><Text style={styles.muted}>{item.type.replaceAll("_", " ")} · {new Date(item.createdAt).toLocaleString("en-IN")}</Text>
        </Pressable>)}
        {query.data?.content.length === 0 ? <Text style={styles.muted}>No notifications yet.</Text> : null}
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
  content: { padding: 18, gap: 11 },
  pushCard: { backgroundColor: "#111827", borderRadius: 15, padding: 15, flexDirection: "row", alignItems: "center", gap: 10 },
  pushTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 13 },
  muted: { color: "#64748B", fontSize: 10, lineHeight: 16, marginTop: 5 },
  pushButton: { backgroundColor: "#FFEDD5", borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10 },
  pushButtonText: { color: "#C2410C", fontWeight: "900", fontSize: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  section: { color: "#0F172A", fontSize: 17, fontWeight: "900" },
  action: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  unread: { borderColor: "#FDBA74", backgroundColor: "#FFFBF5" },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900", flex: 1 },
  unreadTag: { color: "#C2410C", fontSize: 8, fontWeight: "900" },
  message: { color: "#334155", fontSize: 11, lineHeight: 17, marginTop: 7 },
  error: { color: "#B91C1C", fontSize: 11 },
  success: { color: "#15803D", fontSize: 11, fontWeight: "800" },
});