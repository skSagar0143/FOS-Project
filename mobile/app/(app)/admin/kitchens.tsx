import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi } from "@/services/api";
interface Kitchen { id: number; kitchenName: string; ownerName: string; email?: string; phone?: string; city?: string; isOpen: boolean; adminEnabled: boolean; }
interface Page<T> { content: T[]; totalElements: number; }
export default function AdminKitchensScreen() {
  const [search, setSearch] = useState("");
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["mobile", "admin-kitchens", search], queryFn: () => getApi<Page<Kitchen>>(`/admin/kitchens?search=${encodeURIComponent(search)}&page=0&size=50`) });
  const toggle = useMutation({
    mutationFn: (kitchen: Kitchen) => patchApi<Kitchen, { adminEnabled: boolean }>(`/admin/kitchens/${kitchen.id}/status`, { adminEnabled: !kitchen.adminEnabled }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "admin-kitchens"] }),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Kitchen management</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search kitchen, owner or city" placeholderTextColor="#94A3B8" style={styles.search} />
        <Text style={styles.count}>{query.data?.totalElements || 0} kitchens</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((kitchen) => <View key={kitchen.id} style={styles.card}>
          <Text style={styles.name}>{kitchen.kitchenName}</Text><Text style={styles.meta}>Owner: {kitchen.ownerName}</Text><Text style={styles.meta}>{kitchen.city || ""} · {kitchen.phone || kitchen.email}</Text><Text style={styles.meta}>{kitchen.isOpen ? "Open" : "Closed"} · {kitchen.adminEnabled ? "Platform enabled" : "Suspended"}</Text>
          <Pressable disabled={toggle.isPending} onPress={() => toggle.mutate(kitchen)} style={styles.action}><Text style={styles.actionText}>{kitchen.adminEnabled ? "Suspend kitchen" : "Enable kitchen"}</Text></Pressable>
        </View>)}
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
  count: { color: "#64748B", fontSize: 11 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 14 },
  meta: { color: "#64748B", fontSize: 10, marginTop: 5 },
  action: { alignSelf: "flex-start", backgroundColor: "#FFF7ED", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 9, marginTop: 10 },
  actionText: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});