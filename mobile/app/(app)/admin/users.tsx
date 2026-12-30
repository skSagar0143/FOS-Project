import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi } from "@/services/api";
interface User { id: number; fullName: string; email?: string; phone?: string; role: string; status: string; createdAt: string; }
interface Page<T> { content: T[]; totalElements: number; }
export default function AdminUsersScreen() {
  const [search, setSearch] = useState("");
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["mobile", "admin-users", search], queryFn: () => getApi<Page<User>>(`/admin/users?search=${encodeURIComponent(search)}&page=0&size=50`) });
  const status = useMutation({
    mutationFn: ({ user, next }: { user: User; next: string }) => patchApi<User, { status: string }>(`/admin/users/${user.id}/status`, { status: next }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "admin-users"] }),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>User management</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search name, email or phone" placeholderTextColor="#94A3B8" style={styles.search} />
        <Text style={styles.count}>{query.data?.totalElements || 0} users</Text>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.content.map((user) => <View key={user.id} style={styles.card}>
          <View style={{ flex: 1 }}><Text style={styles.name}>{user.fullName}</Text><Text style={styles.meta}>{user.email || user.phone}</Text><Text style={styles.meta}>{user.role.replaceAll("_", " ")} · {user.status}</Text></View>
          <Pressable disabled={status.isPending} onPress={() => status.mutate({ user, next: user.status === "ACTIVE" ? "DISABLED" : "ACTIVE" })} style={styles.action}><Text style={styles.actionText}>{user.status === "ACTIVE" ? "Disable" : "Enable"}</Text></Pressable>
        </View>)}
        {!!status.error && <Text style={styles.error}>{getApiErrorMessage(status.error)}</Text>}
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
  card: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  meta: { color: "#64748B", fontSize: 10, marginTop: 4 },
  action: { backgroundColor: "#FFF7ED", paddingHorizontal: 10, paddingVertical: 9, borderRadius: 9 },
  actionText: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});