import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { postApi, getApiErrorMessage } from "@/services/api";
interface Response { message: string; }
export default function ResetPasswordScreen() {
  const { identifier: initialIdentifier } = useLocalSearchParams<{ identifier?: string }>();
  const [identifier, setIdentifier] = useState(initialIdentifier || "");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit() {
    if (!identifier.trim() || !/^[0-9]{6}$/.test(otp) || newPassword.length < 8 || newPassword !== confirmPassword) {
      setError("Enter the registered identifier, 6-digit OTP, matching passwords and at least 8 password characters."); return;
    }
    setLoading(true); setError(""); setSuccess("");
    try {
      const response = await postApi<Response, { identifier: string; otp: string; newPassword: string; confirmPassword: string }>("/auth/password/reset", { identifier: identifier.trim(), otp, newPassword, confirmPassword });
      setSuccess(response.message || "Password reset successfully.");
      setTimeout(() => router.replace("/login"), 700);
    } catch (cause) { setError(getApiErrorMessage(cause)); }
    finally { setLoading(false); }
  }
  return <SafeAreaView style={styles.safe}><StatusBar style="light" /><View style={styles.content}><Text style={styles.brand}>TS Kitchen</Text><Text style={styles.title}>Reset password</Text><View style={styles.card}><Field label="Email or mobile" value={identifier} onChangeText={setIdentifier} /><Field label="6-digit OTP" value={otp} onChangeText={(v) => setOtp(v.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" /><Field label="New password" value={newPassword} onChangeText={setNewPassword} secureTextEntry /><Field label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />{!!error && <Text style={styles.error}>{error}</Text>}{!!success && <Text style={styles.success}>{success}</Text>}<Pressable disabled={loading} onPress={submit} style={styles.button}>{loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Reset password</Text>}</Pressable></View></View></SafeAreaView>;
}
function Field({ label, value, onChangeText, secureTextEntry, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; secureTextEntry?: boolean; keyboardType?: "default" | "number-pad" }) { return <View style={{ marginTop: 10 }}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} keyboardType={keyboardType || "default"} autoCapitalize="none" placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>; }
const styles = StyleSheet.create({
 safe:{flex:1,backgroundColor:"#111827"},content:{flex:1,justifyContent:"center",padding:24},brand:{color:"#FFFFFF",fontSize:23,fontWeight:"900",textAlign:"center",marginBottom:22},title:{color:"#FFFFFF",fontSize:25,fontWeight:"900",textAlign:"center",marginBottom:20},card:{backgroundColor:"#FFFFFF",borderRadius:20,padding:19},label:{color:"#334155",fontSize:11,fontWeight:"800",marginBottom:6},input:{height:45,borderWidth:1,borderColor:"#E2E8F0",borderRadius:10,paddingHorizontal:12,color:"#0F172A",backgroundColor:"#F8FAFC"},button:{height:49,backgroundColor:"#EA580C",borderRadius:12,alignItems:"center",justifyContent:"center",marginTop:17},buttonText:{color:"#FFFFFF",fontWeight:"900"},error:{color:"#B91C1C",fontSize:11,marginTop:10},success:{color:"#15803D",fontSize:11,marginTop:10}
});