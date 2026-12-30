import { useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { postApi, getApiErrorMessage } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
import type { AuthResponse } from "@/types/auth";
export default function RegisterScreen() {
  const setSession = useAuthStore((state) => state.setSession);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit() {
    if (!fullName.trim() || (!email.trim() && !phone.trim()) || password.length < 8) { setError("Enter your name, email or mobile, and a password of at least 8 characters."); return; }
    setLoading(true); setError("");
    try {
      const response = await postApi<AuthResponse, { fullName: string; email: string | null; phone: string | null; password: string }>("/auth/register", {
        fullName: fullName.trim(), email: email.trim() || null, phone: phone.trim() || null, password,
      });
      await setSession(response);
      router.replace("/(app)");
    } catch (cause) { setError(getApiErrorMessage(cause)); }
    finally { setLoading(false); }
  }
  return (
    <SafeAreaView style={styles.safe}><StatusBar style="light" /><KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}><ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.brand}>🍲 TS Kitchen</Text><Text style={styles.title}>Create your account</Text><Text style={styles.sub}>Join TS Kitchen to place orders and track deliveries.</Text>
      <View style={styles.card}><Field label="Full name" value={fullName} onChangeText={setFullName} /><Field label="Email (optional)" value={email} onChangeText={setEmail} keyboardType="email-address" /><Field label="10-digit mobile (optional)" value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, "").slice(0, 10))} keyboardType="phone-pad" /><Field label="Password (8–72 characters)" value={password} onChangeText={setPassword} secureTextEntry />
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable disabled={loading} onPress={submit} style={styles.button}>{loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Create account</Text>}</Pressable>
      </View>
      <Pressable onPress={() => router.replace("/login")}><Text style={styles.link}>Already have an account? Sign in</Text></Pressable>
    </ScrollView></KeyboardAvoidingView></SafeAreaView>
  );
}
function Field({ label, value, onChangeText, secureTextEntry, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; secureTextEntry?: boolean; keyboardType?: "default" | "email-address" | "phone-pad" }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} keyboardType={keyboardType || "default"} autoCapitalize={keyboardType === "email-address" ? "none" : "words"} placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#111827" }, flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", padding: 24 },
  brand: { color: "#FFFFFF", fontSize: 24, fontWeight: "900", textAlign: "center", marginBottom: 25 },
  title: { color: "#FFFFFF", fontSize: 25, fontWeight: "900", textAlign: "center" },
  sub: { color: "#CBD5E1", fontSize: 12, textAlign: "center", marginTop: 8, marginBottom: 23 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 19 },
  field: { marginTop: 11 },
  label: { color: "#334155", fontSize: 11, fontWeight: "800", marginBottom: 6 },
  input: { height: 47, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 11, paddingHorizontal: 12, color: "#0F172A", backgroundColor: "#F8FAFC" },
  error: { color: "#B91C1C", fontSize: 11, marginTop: 12 },
  button: { height: 49, backgroundColor: "#EA580C", borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 18 },
  buttonText: { color: "#FFFFFF", fontWeight: "900" },
  link: { color: "#FDBA74", textAlign: "center", fontSize: 12, fontWeight: "800", marginTop: 22 },
});