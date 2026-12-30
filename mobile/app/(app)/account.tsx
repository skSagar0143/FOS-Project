import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi, postApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
interface Profile { id: number; fullName: string; email?: string | null; phone?: string | null; role: string; status: string; emailVerified?: boolean; phoneVerified?: boolean; }
export default function AccountScreen() {
  const client = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["mobile", "my-profile"], queryFn: () => getApi<Profile>("/users/me") });
  useEffect(() => {
    if (!query.data) return;
    setFullName(query.data.fullName || "");
    setEmail(query.data.email || "");
    setPhone(query.data.phone || "");
  }, [query.data]);
  const update = useMutation({
    mutationFn: () => patchApi<Profile, { fullName: string; email: string | null; phone: string | null }>("/users/me", { fullName: fullName.trim(), email: email.trim() || null, phone: phone.trim() || null }),
    onSuccess: async (profile) => { setUser(profile); setMessage("Profile updated."); await client.invalidateQueries({ queryKey: ["mobile", "my-profile"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const password = useMutation({
    mutationFn: () => postApi<void, { currentPassword: string; newPassword: string }>("/users/me/change-password", { currentPassword, newPassword }),
    onSuccess: () => { setCurrentPassword(""); setNewPassword(""); setMessage("Password changed successfully."); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>My account</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data ? <View style={styles.card}>
          <Text style={styles.section}>Personal information</Text>
          <Field label="Full name" value={fullName} onChangeText={setFullName} />
          <Field label="Email" value={email} onChangeText={setEmail} />
          <Field label="Mobile number" value={phone} onChangeText={setPhone} />
          <Text style={styles.meta}>Role: {query.data.role.replaceAll("_", " ")} · Account: {query.data.status}</Text>
          <Pressable disabled={update.isPending} onPress={() => update.mutate()} style={styles.primary}>{update.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Save profile</Text>}</Pressable>
        </View> : null}
        <View style={styles.card}>
          <Text style={styles.section}>Change password</Text>
          <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
          <Field label="New password (at least 8 characters)" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
          <Pressable disabled={password.isPending || newPassword.length < 8 || !currentPassword} onPress={() => password.mutate()} style={styles.primary}>{password.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Update password</Text>}</Pressable>
        </View>
        <Pressable onPress={() => router.push("/addresses")} style={styles.link}><Text style={styles.linkText}>Manage delivery addresses</Text><Text style={styles.arrow}>›</Text></Pressable>
        <Pressable onPress={() => router.push("/notification-settings")} style={styles.link}><Text style={styles.linkText}>Notification preferences</Text><Text style={styles.arrow}>›</Text></Pressable>
        {!!message && <Text style={styles.message}>{message}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
function Field({ label, value, onChangeText, secureTextEntry }: { label: string; value: string; onChangeText: (value: string) => void; secureTextEntry?: boolean }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} autoCapitalize="none" placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 12 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 16, fontWeight: "900" },
  field: { marginTop: 10 },
  label: { color: "#334155", fontSize: 11, fontWeight: "800", marginBottom: 6 },
  input: { height: 44, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 12, color: "#0F172A", backgroundColor: "#F8FAFC" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 10 },
  primary: { backgroundColor: "#EA580C", height: 47, borderRadius: 11, alignItems: "center", justifyContent: "center", marginTop: 14 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  link: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#FFFFFF", padding: 16, borderRadius: 13, borderWidth: 1, borderColor: "#E2E8F0" },
  linkText: { color: "#0F172A", fontSize: 13, fontWeight: "800" },
  arrow: { color: "#EA580C", fontSize: 22 },
  message: { color: "#C2410C", fontSize: 11 },
  error: { color: "#B91C1C", fontSize: 12 },
});