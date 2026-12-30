import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi } from "@/services/api";
interface Ticket { id: number; ticketNumber: string; subject: string; category: string; description: string; status: string; priority: string; createdAt: string; adminResponse?: string; }
interface Page<T> { content: T[]; totalElements: number; }
export default function SupportScreen() {
  const client = useQueryClient();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("ORDER");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["mobile", "support-tickets"], queryFn: () => getApi<Page<Ticket>>("/support/tickets/mine?page=0&size=30") });
  const create = useMutation({
    mutationFn: () => postApi<Ticket, { subject: string; category: string; description: string }>("/support/tickets", { subject: subject.trim(), category, description: description.trim() }),
    onSuccess: async () => { setSubject(""); setDescription(""); setMessage("Support ticket submitted."); await client.invalidateQueries({ queryKey: ["mobile", "support-tickets"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Help & support</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.form}><Text style={styles.section}>Create a support ticket</Text><Field label="Subject" value={subject} onChangeText={setSubject} /><Text style={styles.label}>Category</Text><View style={styles.chips}>{["ORDER", "PAYMENT", "DELIVERY", "ACCOUNT", "OTHER"].map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}><Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text></Pressable>)}</View><Text style={styles.label}>Describe your issue</Text><TextInput value={description} onChangeText={setDescription} multiline maxLength={4000} placeholder="Tell us how we can help" placeholderTextColor="#94A3B8" style={styles.textarea} /><Pressable disabled={create.isPending || !subject.trim() || !description.trim()} onPress={() => create.mutate()} style={styles.primary}>{create.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Submit ticket</Text>}</Pressable>{!!message && <Text style={styles.message}>{message}</Text>}</View>
        <Text style={styles.section}>Your tickets</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((ticket) => <View key={ticket.id} style={styles.card}><View style={styles.row}><Text style={styles.name}>{ticket.ticketNumber}</Text><Text style={styles.status}>{ticket.status}</Text></View><Text style={styles.name}>{ticket.subject}</Text><Text style={styles.meta}>{ticket.category} · {ticket.priority} · {new Date(ticket.createdAt).toLocaleDateString("en-IN")}</Text><Text style={styles.meta}>{ticket.description}</Text>{ticket.adminResponse ? <Text style={styles.response}>Support: {ticket.adminResponse}</Text> : null}</View>)}
      </ScrollView>
    </SafeAreaView>
  );
}
function Field({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) { return <View style={{ marginTop: 8 }}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>; }
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, gap: 12, paddingBottom: 42 },
  form: { backgroundColor: "#FFFFFF", borderRadius: 15, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 16, fontWeight: "900" },
  label: { color: "#334155", fontSize: 10, fontWeight: "800", marginTop: 10, marginBottom: 5 },
  input: { height: 42, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 9, paddingHorizontal: 10, color: "#0F172A", backgroundColor: "#F8FAFC" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: "#F1F5F9", borderRadius: 9, paddingHorizontal: 9, paddingVertical: 7 },
  chipActive: { backgroundColor: "#EA580C" },
  chipText: { color: "#475569", fontSize: 9, fontWeight: "800" },
  chipTextActive: { color: "#FFFFFF" },
  textarea: { minHeight: 85, textAlignVertical: "top", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, padding: 10, color: "#0F172A", backgroundColor: "#F8FAFC" },
  primary: { height: 46, backgroundColor: "#EA580C", borderRadius: 11, alignItems: "center", justifyContent: "center", marginTop: 12 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  message: { color: "#C2410C", fontSize: 10, marginTop: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  name: { color: "#0F172A", fontSize: 12, fontWeight: "900" },
  status: { color: "#C2410C", fontSize: 9, fontWeight: "900" },
  meta: { color: "#64748B", fontSize: 10, lineHeight: 16, marginTop: 5 },
  response: { color: "#15803D", fontSize: 11, marginTop: 8, lineHeight: 17 },
  error: { color: "#B91C1C", fontSize: 12 },
});