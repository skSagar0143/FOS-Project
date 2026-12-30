import { useState } from "react";
import { router } from "expo-router";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { postApi, getApiErrorMessage } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";
import type { AuthResponse, LoginPayload } from "@/types/auth";

export default function LoginScreen() {
  const setSession = useAuthStore((state) => state.setSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError("Enter your email/mobile number and password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await postApi<AuthResponse, LoginPayload>("/auth/login", {
        email: email.trim(),
        password,
      });
      await setSession(response);
      router.replace("/(app)");
    } catch (cause) {
      setError(getApiErrorMessage(cause, "Unable to sign in."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}><StatusBar style="light" />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.brandMark}><Text style={styles.brandEmoji}>🍲</Text></View>
        <Text style={styles.brand}>TS Kitchen</Text>
        <Text style={styles.subtitle}>Good food. Freshly made. Delivered to you.</Text>

        <View style={styles.card}>
          <Text style={styles.heading}>Welcome back</Text>
          <Text style={styles.helper}>Sign in to continue to your TS Kitchen account.</Text>
          <Text style={styles.label}>Email or mobile number</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Enter email or mobile"
            placeholderTextColor="#94A3B8"
            style={styles.input}
            returnKeyType="next"
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Enter password"
            placeholderTextColor="#94A3B8"
            style={styles.input}
            onSubmitEditing={handleLogin}
            returnKeyType="go"
          />
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <Pressable accessibilityRole="button" onPress={handleLogin} disabled={loading} style={({ pressed }) => [styles.button, pressed && styles.pressed, loading && styles.disabled]}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Sign in</Text>}
          </Pressable>
          <View style={styles.linkRow}>
            <Pressable onPress={() => router.push("/forgot-password")}><Text style={styles.link}>Forgot password?</Text></Pressable>
            <Pressable onPress={() => router.push("/register")}><Text style={styles.link}>Create account</Text></Pressable>
          </View>
          <Text style={styles.note}>Your account role determines which workspace opens after sign-in.</Text>
        </View>
        <Text style={styles.footer}>TS Kitchen · Tast & See</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#111827" },
  container: { flex: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 28 },
  brandMark: { width: 64, height: 64, borderRadius: 22, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: 14 },
  brandEmoji: { fontSize: 32 },
  brand: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", textAlign: "center", letterSpacing: 0.2 },
  subtitle: { color: "#CBD5E1", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 30 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 24, padding: 22, shadowColor: "#000000", shadowOpacity: 0.18, shadowRadius: 22, elevation: 8 },
  heading: { color: "#111827", fontSize: 23, fontWeight: "800" },
  helper: { color: "#64748B", fontSize: 13, marginTop: 6, marginBottom: 22, lineHeight: 19 },
  label: { color: "#334155", fontSize: 13, fontWeight: "700", marginBottom: 8, marginTop: 12 },
  input: { height: 50, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 13, paddingHorizontal: 14, color: "#0F172A", backgroundColor: "#F8FAFC", fontSize: 15 },
  error: { color: "#B91C1C", fontSize: 13, marginTop: 12, lineHeight: 19 },
  button: { height: 52, backgroundColor: "#EA580C", borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 22 },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  pressed: { opacity: 0.86 },
  disabled: { opacity: 0.65 },
  linkRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  link: { color: "#C2410C", fontSize: 11, fontWeight: "800" },
  note: { color: "#64748B", fontSize: 11, textAlign: "center", marginTop: 16, lineHeight: 17 },
  footer: { color: "#94A3B8", textAlign: "center", fontSize: 12, marginTop: 26 },
});