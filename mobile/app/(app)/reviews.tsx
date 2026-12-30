import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi } from "@/services/api";
interface Order { id: number; orderNumber: string; status: string; }
interface Page<T> { content: T[]; }
interface Review { id: number; orderId: number; kitchenName: string; rating: number; comment?: string; createdAt: string; }
export default function ReviewsScreen() {
  const client = useQueryClient();
  const [orderId, setOrderId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const orders = useQuery({ queryKey: ["mobile", "customer-orders"], queryFn: () => getApi<Page<Order>>("/customers/orders?page=0&size=50") });
  const reviews = useQuery({ queryKey: ["mobile", "my-reviews"], queryFn: () => getApi<Page<Review>>("/reviews/my-reviews?page=0&size=30") });
  const create = useMutation({
    mutationFn: () => postApi<Review, { orderId: number; rating: number; comment: string }>("/reviews/kitchen", { orderId: orderId!, rating, comment: comment.trim() }),
    onSuccess: async () => { setMessage("Thank you for your review."); setOrderId(null); setComment(""); await client.invalidateQueries({ queryKey: ["mobile", "my-reviews"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const eligible = (orders.data?.content || []).filter((order) => order.status === "DELIVERED");
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Reviews</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.form}><Text style={styles.section}>Rate your kitchen experience</Text><Text style={styles.label}>Choose a delivered order</Text>{eligible.map((order) => <Pressable key={order.id} onPress={() => setOrderId(order.id)} style={[styles.option, orderId === order.id && styles.selected]}><Text style={styles.optionText}>{order.orderNumber}</Text></Pressable>)}{eligible.length === 0 ? <Text style={styles.meta}>Delivered orders will appear here when they're ready for review.</Text> : null}<Text style={styles.label}>Rating</Text><View style={styles.stars}>{[1,2,3,4,5].map((value) => <Pressable key={value} onPress={() => setRating(value)}><Text style={[styles.star, value <= rating && styles.starActive]}>★</Text></Pressable>)}</View><TextInput value={comment} onChangeText={setComment} placeholder="Share your feedback (optional)" placeholderTextColor="#94A3B8" multiline style={styles.textarea} /><Pressable disabled={!orderId || create.isPending} onPress={() => create.mutate()} style={styles.primary}>{create.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Submit review</Text>}</Pressable>{!!message && <Text style={styles.message}>{message}</Text>}</View>
        <Text style={styles.section}>Your reviews</Text>
        {reviews.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {reviews.error ? <Text style={styles.error}>{getApiErrorMessage(reviews.error)}</Text> : null}
        {reviews.data?.content.map((review) => <View key={review.id} style={styles.card}><Text style={styles.name}>{review.kitchenName} · {"★".repeat(review.rating)}</Text><Text style={styles.meta}>Order #{review.orderId} · {new Date(review.createdAt).toLocaleDateString("en-IN")}</Text><Text style={styles.meta}>{review.comment}</Text></View>)}
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, gap: 12, paddingBottom: 42 },
  form: { backgroundColor: "#FFFFFF", borderRadius: 15, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 16, fontWeight: "900" },
  label: { color: "#334155", fontSize: 10, fontWeight: "800", marginTop: 12, marginBottom: 6 },
  option: { backgroundColor: "#F8FAFC", padding: 10, borderRadius: 9, borderWidth: 1, borderColor: "#E2E8F0", marginTop: 5 },
  selected: { borderColor: "#EA580C", backgroundColor: "#FFF7ED" },
  optionText: { color: "#0F172A", fontSize: 11, fontWeight: "800" },
  stars: { flexDirection: "row", gap: 8 },
  star: { color: "#CBD5E1", fontSize: 29 },
  starActive: { color: "#F59E0B" },
  textarea: { minHeight: 78, textAlignVertical: "top", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, padding: 10, color: "#0F172A", backgroundColor: "#F8FAFC", marginTop: 10 },
  primary: { backgroundColor: "#EA580C", borderRadius: 11, height: 46, alignItems: "center", justifyContent: "center", marginTop: 12 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  message: { color: "#C2410C", fontSize: 10, marginTop: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 12 },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  error: { color: "#B91C1C", fontSize: 12 },
});