import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi } from "@/services/api";
interface Ticket { id: number; ticketNumber: string; subject: string; category: string; description: string; status: string; priority: string; customerName: string; customerEmail?: string; customerPhone?: string; adminResponse?: string; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
const statuses = ["OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER", "RESOLVED", "CLOSED"];
const priorities = ["LOW", "NORMAL", "HIGH", "URGENT"];
export default function AdminSupportScreen() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [responseDrafts, setResponseDrafts] = useState<Record<number, string>>({});
  const query = useQuery({ queryKey: ["mobile", "admin-support", search], queryFn: () => getApi<Page<Ticket>>(`/admin/support/tickets?search=${encodeURIComponent(search)}&page=0&size=50`) });
  const update = useMutation({
    mutationFn: ({ ticket, status, priority }: { ticket: Ticket; status: string; priority: string }) => patchApi<Ticket, { status: string; priority: string; adminResponse: string }>(`/admin/support/tickets/${ticket.id}`, { status, priority, adminResponse: responseDrafts[ticket.id] ?? ticket.adminResponse ?? "" }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "admin-support"] }),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Support tickets</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search ticket, customer or subject" placeholderTextColor="#94A3B8" style={styles.search} />
        <Text style={styles.meta}>{query.data?.totalElements || 0} tickets</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((ticket) => {
          const nextStatus = statuses[(statuses.indexOf(ticket.status) + 1) % statuses.length];
          const nextPriority = priorities[(priorities.indexOf(ticket.priority) + 1) % priorities.length];
          return <View key={ticket.id} style={styles.card}>
            <View style={styles.row}><Text style={styles.name}>{ticket.ticketNumber}</Text><Text style={styles.status}>{ticket.status}</Text></View>
            <Text style={styles.subject}>{ticket.subject}</Text><Text style={styles.meta}>{ticket.customerName} · {ticket.customerEmail || ticket.customerPhone}</Text><Text style={styles.body}>{ticket.description}</Text>
            <View style={styles.row}><Text style={styles.meta}>{ticket.category} · Priority {ticket.priority}</Text><Text style={styles.meta}>{new Date(ticket.createdAt).toLocaleDateString("en-IN")}</Text></View>
            <Text style={styles.label}>Admin response</Text><TextInput value={responseDrafts[ticket.id] ?? ticket.adminResponse ?? ""} onChangeText={(v) => setResponseDrafts((current) => ({ ...current, [ticket.id]: v }))} multiline style={styles.textarea} placeholder="Write a response" placeholderTextColor="#94A3B8" />
            <View style={styles.actions}><Pressable disabled={update.isPending} onPress={() => update.mutate({ ticket, status: nextStatus, priority: ticket.priority })} style={styles.action}><Text style={styles.actionText}>Next: {nextStatus}</Text></Pressable><Pressable disabled={update.isPending} onPress={() => update.mutate({ ticket, status: ticket.status, priority: nextPriority })} style={styles.action}><Text style={styles.actionText}>Priority: {nextPriority}</Text></Pressable></View>
          </View>;
        })}
        {!!update.error && <Text style={styles.error}>{getApiErrorMessage(update.error)}</Text>}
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
  search: { height: 46, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 11, paddingHorizontal: 13, color: "#0F172A", backgroundColor: "#FFFFFF" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 5 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 12 },
  status: { color: "#C2410C", fontSize: 9, fontWeight: "900" },
  subject: { color: "#0F172A", fontSize: 13, fontWeight: "800", marginTop: 7 },
  body: { color: "#334155", fontSize: 11, lineHeight: 17, marginTop: 7 },
  label: { color: "#334155", fontSize: 10, fontWeight: "800", marginTop: 10, marginBottom: 5 },
  textarea: { minHeight: 65, textAlignVertical: "top", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 9, padding: 9, color: "#0F172A", backgroundColor: "#F8FAFC", fontSize: 11 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 9 },
  action: { backgroundColor: "#FFF7ED", borderRadius: 9, paddingHorizontal: 10, paddingVertical: 9 },
  actionText: { color: "#C2410C", fontSize: 9, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});