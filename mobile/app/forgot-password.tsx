import { useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { postApi, getApiErrorMessage } from "@/services/api";
interface Response { message: string; expiresInSeconds?: number; }
export default function ForgotPasswordScreen() {
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit() {
    if (!identifier.trim()) { setError("Enter your registered email or mobile number."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      const response = await postApi<Response, { identifier: string }>("/auth/password/forgot", { identifier: identifier.trim() });
      setMessage(response.message || "If the account exists, an OTP has been sent.");
      router.push({ pathname: "/reset-password", params: { identifier: identifier.trim() } });
    } catch (cause) { setError(getApiErrorMessage(cause)); }
    finally { setLoading(false); }
  }
  return <SafeAreaView style={styles.safe}><StatusBar style="light" /><View style={styles.content}><Text style={styles.brand}>TS Kitchen</Text><Text style={styles.title}>Forgot password?</Text><Text style={styles.sub}>Enter your registered email or mobile number. We'll send a one-time code.</Text><View style={styles.card}><Text style={styles.label}>Email or mobile</Text><TextInput value={identifier} onChangeText={setIdentifier} autoCapitalize="none" placeholder="Email or mobile number" placeholderTextColor="#94A3B8" style={styles.input} />{!!error && <Text style={styles.error}>{error}</Text>}{!!message && <Text style={styles.success}>{message}</Text>}<Pressable disabled={loading} onPress={submit} style={styles.button}>{loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Send OTP</Text>}</Pressable></View><Pressable onPress={() => router.back()}><Text style={styles.link}>Back to sign in</Text></Pressable></View></SafeAreaView>;
}
const styles = StyleSheet.create({
 safe:{flex:1,backgroundColor:"#111827"},content:{flex:1,justifyContent:"center",padding:24},brand:{color:"#FFFFFF",fontSize:23,fontWeight:"900",textAlign:"center",marginBottom:22},title:{color:"#FFFFFF",fontSize:25,fontWeight:"900",textAlign:"center"},sub:{color:"#CBD5E1",fontSize:12,textAlign:"center",lineHeight:18,marginTop:8,marginBottom:22},card:{backgroundColor:"#FFFFFF",borderRadius:20,padding:19},label:{color:"#334155",fontSize:11,fontWeight:"800",marginBottom:7},input:{height:48,borderWidth:1,borderColor:"#E2E8F0",borderRadius:11,paddingHorizontal:12,color:"#0F172A",backgroundColor:"#F8FAFC"},button:{height:49,backgroundColor:"#EA580C",borderRadius:12,alignItems:"center",justifyContent:"center",marginTop:17},buttonText:{color:"#FFFFFF",fontWeight:"900"},error:{color:"#B91C1C",fontSize:11,marginTop:10},success:{color:"#15803D",fontSize:11,marginTop:10},link:{color:"#FDBA74",fontSize:12,fontWeight:"800",textAlign:"center",marginTop:22}
});