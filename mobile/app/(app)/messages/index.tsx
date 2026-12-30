import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage } from "@/services/api";
interface Conversation { id: number; orderId: number; orderNumber: string; status: string; unreadCount: number; lastMessageAt?: string; }
export default function MessagesScreen() {
  const query = useQuery({ queryKey: ["mobile", "conversations"], queryFn: () => getApi<Conversation[]>("/conversations") });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Messages</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.map((conversation) => <Pressable key={conversation.id} onPress={() => router.push({ pathname: "/messages/[orderId]", params: { orderId: String(conversation.orderId) } })} style={styles.card}>
          <View style={styles.row}><Text style={styles.name}>Order {conversation.orderNumber}</Text>{conversation.unreadCount > 0 ? <Text style={styles.unread}>{conversation.unreadCount} unread</Text> : null}</View>
          <Text style={styles.meta}>{conversation.status} · {conversation.lastMessageAt ? new Date(conversation.lastMessageAt).toLocaleString("en-IN") : "No messages yet"}</Text>
          <Text style={styles.action}>Open conversation →</Text>
        </Pressable>)}
        {query.data?.length === 0 ? <Text style={styles.meta}>No conversations yet. Order conversations appear here after an order is placed.</Text> : null}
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
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  unread: { color: "#C2410C", fontSize: 9, fontWeight: "900" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  action: { color: "#C2410C", fontSize: 11, fontWeight: "900", marginTop: 10 },
  error: { color: "#B91C1C", fontSize: 12 },
});