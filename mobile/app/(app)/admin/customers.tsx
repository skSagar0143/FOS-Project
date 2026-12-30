import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi } from "@/services/api";
interface Customer { id: number; fullName: string; email?: string; phone?: string; status: string; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
export default function AdminCustomersScreen() {
  const [search, setSearch] = useState("");
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["mobile", "admin-customers", search], queryFn: () => getApi<Page<Customer>>(`/admin/customers?search=${encodeURIComponent(search)}&page=0&size=50`) });
  const toggle = useMutation({ mutationFn: ({ customer, status }: { customer: Customer; status: string }) => patchApi<Customer, { status: string }>(`/admin/customers/${customer.id}/status`, { status }), onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "admin-customers"] }) });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Customer management</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search customers" placeholderTextColor="#94A3B8" style={styles.search} />
        <Text style={styles.meta}>{query.data?.totalElements || 0} customers</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((customer) => <View key={customer.id} style={styles.card}><View style={{ flex: 1 }}><Text style={styles.name}>{customer.fullName}</Text><Text style={styles.meta}>{customer.email || customer.phone}</Text><Text style={styles.meta}>ID {customer.id} · {customer.status}</Text></View><Pressable onPress={() => toggle.mutate({ customer, status: customer.status === "ACTIVE" ? "DISABLED" : "ACTIVE" })} style={styles.action}><Text style={styles.actionText}>{customer.status === "ACTIVE" ? "Disable" : "Enable"}</Text></Pressable></View>)}
        {!!toggle.error && <Text style={styles.error}>{getApiErrorMessage(toggle.error)}</Text>}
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
  card: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  action: { backgroundColor: "#FFF7ED", borderRadius: 9, paddingHorizontal: 11, paddingVertical: 9 },
  actionText: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});