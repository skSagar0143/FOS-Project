import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi, patchApi } from "@/services/api";

interface Kitchen { id: number; }
interface Member { id: number; fullName: string; email?: string; phone?: string; role: string; status: string; }
interface Payload { fullName: string; email: string; phone: string; password: string; role: "KITCHEN_MANAGER" | "KITCHEN_STAFF" | "DELIVERY_PERSON"; }

export default function KitchenMembersScreen() {
  const client = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Payload["role"]>("KITCHEN_STAFF");
  const [message, setMessage] = useState("");
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchenId = kitchens.data?.[0]?.id;
  const members = useQuery({ queryKey: ["mobile", "kitchen-members", kitchenId], queryFn: () => getApi<Member[]>(`/kitchen/${kitchenId}/members`), enabled: Boolean(kitchenId) });
  const create = useMutation({
    mutationFn: (payload: Payload) => role === "DELIVERY_PERSON"
      ? postApi<Member, { fullName: string; email: string; phone: string; password: string; role: string }>("/users/staff", { fullName: payload.fullName, email: payload.email, phone: payload.phone, password: payload.password, role: payload.role })
      : postApi<Member, Payload>(`/kitchen/${kitchenId}/members`, payload),
    onSuccess: async () => {
      setFullName(""); setEmail(""); setPhone(""); setPassword(""); setMessage(role === "DELIVERY_PERSON" ? "Delivery partner created." : "Team member created.");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["mobile", "kitchen-members", kitchenId] }),
        client.invalidateQueries({ queryKey: ["mobile", "kitchen-drivers", kitchenId] }),
      ]);
    },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const toggle = useMutation({
    mutationFn: ({ member, status }: { member: Member; status: string }) => member.role === "DELIVERY_PERSON"
      ? patchApi<Member, { status: string }>(`/users/${member.id}/status`, { status })
      : patchApi<Member, { status: string }>(`/kitchen/${kitchenId}/members/${member.id}`, { status }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "kitchen-members", kitchenId] }),
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  function submit() {
    if (!fullName.trim() || (!email.trim() && !phone.trim()) || password.length < 8 || (role === "DELIVERY_PERSON" && (!email.trim() || !/^[6-9][0-9]{9}$/.test(phone)))) { setMessage(role === "DELIVERY_PERSON" ? "Delivery partners require name, valid email, 10-digit phone and password." : "Enter name, email or phone, and a password of at least 8 characters."); return; }
    create.mutate({ fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), password, role });
  }
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Kitchen team</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.form}>
          <Text style={styles.section}>Create team account</Text>
          <Field label="Full name" value={fullName} onChangeText={setFullName} />
          <Field label="Email (optional)" value={email} onChangeText={setEmail} />
          <Field label="10-digit mobile (optional)" value={phone} onChangeText={setPhone} />
          <Field label="Temporary password (min 8 characters)" value={password} onChangeText={setPassword} secureTextEntry />
          <Text style={styles.label}>Role</Text>
          <View style={styles.row}><Pressable onPress={() => setRole("KITCHEN_STAFF")} style={[styles.role, role === "KITCHEN_STAFF" && styles.roleActive]}><Text style={[styles.roleText, role === "KITCHEN_STAFF" && styles.roleTextActive]}>Staff</Text></Pressable><Pressable onPress={() => setRole("KITCHEN_MANAGER")} style={[styles.role, role === "KITCHEN_MANAGER" && styles.roleActive]}><Text style={[styles.roleText, role === "KITCHEN_MANAGER" && styles.roleTextActive]}>Manager</Text></Pressable><Pressable onPress={() => setRole("DELIVERY_PERSON")} style={[styles.role, role === "DELIVERY_PERSON" && styles.roleActive]}><Text style={[styles.roleText, role === "DELIVERY_PERSON" && styles.roleTextActive]}>Delivery</Text></Pressable></View>
          <Pressable disabled={create.isPending || !kitchenId} onPress={submit} style={styles.primary}>{create.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Create account</Text>}</Pressable>
          {!!message && <Text style={styles.message}>{message}</Text>}
        </View>
        <Text style={styles.section}>Current members</Text>
        {members.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {(members.error || kitchens.error) ? <Text style={styles.error}>{getApiErrorMessage(members.error || kitchens.error)}</Text> : null}
        {members.data?.map((member) => <View key={member.id} style={styles.card}><View style={{ flex: 1 }}><Text style={styles.name}>{member.fullName}</Text><Text style={styles.muted}>{member.role.replaceAll("_", " ")} · {member.status}</Text><Text style={styles.muted}>{member.email || member.phone}</Text></View><Pressable onPress={() => toggle.mutate({ member, status: member.status === "ACTIVE" ? (member.role === "DELIVERY_PERSON" ? "DISABLED" : "INACTIVE") : "ACTIVE" })} style={styles.secondary}><Text style={styles.secondaryText}>{member.status === "ACTIVE" ? "Disable" : "Enable"}</Text></Pressable></View>)}
      </ScrollView>
    </SafeAreaView>
  );
}
function Field({ label, value, onChangeText, secureTextEntry }: { label: string; value: string; onChangeText: (value: string) => void; secureTextEntry?: boolean }) {
  return <View style={{ marginTop: 8 }}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} autoCapitalize="none" placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 40, gap: 13 },
  form: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 17, fontWeight: "900" },
  label: { color: "#334155", fontSize: 11, fontWeight: "800", marginTop: 8, marginBottom: 5 },
  input: { height: 43, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 11, color: "#0F172A", backgroundColor: "#F8FAFC" },
  row: { flexDirection: "row", gap: 8 },
  role: { backgroundColor: "#F1F5F9", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  roleActive: { backgroundColor: "#EA580C" },
  roleText: { color: "#475569", fontSize: 11, fontWeight: "800" },
  roleTextActive: { color: "#FFFFFF" },
  primary: { backgroundColor: "#EA580C", borderRadius: 11, height: 46, alignItems: "center", justifyContent: "center", marginTop: 14 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  message: { color: "#C2410C", fontSize: 11, marginTop: 8 },
  card: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontSize: 13, fontWeight: "900" },
  muted: { color: "#64748B", fontSize: 10, marginTop: 5 },
  secondary: { backgroundColor: "#FFF7ED", borderRadius: 9, paddingHorizontal: 11, paddingVertical: 9 },
  secondaryText: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});