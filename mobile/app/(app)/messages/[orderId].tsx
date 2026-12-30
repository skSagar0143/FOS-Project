import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi, putApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
interface Message { id: number; senderId: number; senderName: string; messageType: string; content?: string; createdAt: string; }
interface Page<T> { content: T[]; }
export default function ConversationScreen() {
  const { orderId: rawOrderId } = useLocalSearchParams<{ orderId: string }>();
  const orderId = Number(rawOrderId);
  const userId = useAuthStore((state) => state.user?.id);
  const [content, setContent] = useState("");
  const client = useQueryClient();
  const messages = useQuery({ queryKey: ["mobile", "messages", orderId], queryFn: () => getApi<Page<Message>>(`/orders/${orderId}/messages?page=0&size=100`), enabled: Number.isFinite(orderId), refetchInterval: 10_000 });
  useEffect(() => { void putApi<void>(`/orders/${orderId}/messages/read`).catch(() => undefined); }, [orderId]);
  const send = useMutation({
    mutationFn: (value: string) => postApi<Message, { messageType: "TEXT"; content: string }>(`/orders/${orderId}/messages`, { messageType: "TEXT", content: value }),
    onSuccess: async () => { setContent(""); await client.invalidateQueries({ queryKey: ["mobile", "messages", orderId] }); },
  });
  function submit() { if (content.trim()) send.mutate(content.trim()); }
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Order conversation</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {messages.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {messages.error ? <Text style={styles.error}>{getApiErrorMessage(messages.error)}</Text> : null}
        {messages.data?.content.slice().reverse().map((message) => {
          const mine = message.senderId === userId;
          return <View key={message.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}><Text style={[styles.sender, mine && styles.senderMine]}>{mine ? "You" : message.senderName}</Text><Text style={[styles.message, mine && styles.messageMine]}>{message.content || (message.messageType === "IMAGE" ? "Image attachment" : "Attachment")}</Text><Text style={[styles.time, mine && styles.timeMine]}>{new Date(message.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</Text></View>;
        })}
      </ScrollView>
      <View style={styles.composer}><TextInput value={content} onChangeText={setContent} placeholder="Write a message…" placeholderTextColor="#94A3B8" style={styles.input} multiline /><Pressable disabled={send.isPending || !content.trim()} onPress={submit} style={styles.send}><Text style={styles.sendText}>{send.isPending ? "…" : "Send"}</Text></Pressable></View>
      {!!send.error && <Text style={styles.error}>{getApiErrorMessage(send.error)}</Text>}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 18, fontWeight: "900" },
  content: { padding: 15, gap: 10 },
  bubble: { maxWidth: "84%", borderRadius: 15, padding: 12 },
  mine: { alignSelf: "flex-end", backgroundColor: "#EA580C" },
  theirs: { alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0" },
  sender: { color: "#C2410C", fontSize: 9, fontWeight: "900" },
  senderMine: { color: "#FFEDD5" },
  message: { color: "#0F172A", fontSize: 12, lineHeight: 18, marginTop: 5 },
  messageMine: { color: "#FFFFFF" },
  time: { color: "#94A3B8", fontSize: 8, marginTop: 6, textAlign: "right" },
  timeMine: { color: "#FFEDD5" },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 9, padding: 12, backgroundColor: "#FFFFFF", borderTopWidth: 1, borderColor: "#E2E8F0" },
  input: { flex: 1, minHeight: 44, maxHeight: 110, backgroundColor: "#F8FAFC", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 13, paddingHorizontal: 12, paddingVertical: 10, color: "#0F172A" },
  send: { backgroundColor: "#EA580C", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 13 },
  sendText: { color: "#FFFFFF", fontWeight: "900", fontSize: 11 },
  error: { color: "#B91C1C", fontSize: 11, padding: 10 },
});