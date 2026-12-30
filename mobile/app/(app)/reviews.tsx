import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { deleteApi, getApi, getApiErrorMessage, postApi, putApi } from "@/services/api";
interface OrderItem { foodItemId: number; foodName: string; }
interface Order { id: number; orderNumber: string; status: string; items: OrderItem[]; }
interface Page<T> { content: T[]; }
interface Review { id: number; orderId: number; kitchenName?: string; foodItemId?: number | null; foodItemName?: string; rating: number; comment?: string; createdAt: string; }
type ReviewType = "KITCHEN" | "FOOD_ITEM";
export default function ReviewsScreen() {
  const client = useQueryClient();
  const [orderId, setOrderId] = useState<number | null>(null);
  const [foodItemId, setFoodItemId] = useState<number | null>(null);
  const [reviewType, setReviewType] = useState<ReviewType>("KITCHEN");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [message, setMessage] = useState("");
  const orders = useQuery({ queryKey: ["mobile", "customer-orders"], queryFn: () => getApi<Page<Order>>("/customers/orders?page=0&size=50") });
  const reviews = useQuery({ queryKey: ["mobile", "my-reviews"], queryFn: () => getApi<Page<Review>>("/reviews/my-reviews?page=0&size=50") });
  const create = useMutation({
    mutationFn: () => reviewType === "KITCHEN"
      ? postApi<Review, { orderId: number; rating: number; comment: string }>("/reviews/kitchen", { orderId: orderId!, rating, comment: comment.trim() })
      : postApi<Review, { orderId: number; foodItemId: number; rating: number; comment: string }>("/reviews/food-item", { orderId: orderId!, foodItemId: foodItemId!, rating, comment: comment.trim() }),
    onSuccess: async () => { setMessage("Thank you for your review."); setOrderId(null); setFoodItemId(null); setComment(""); await client.invalidateQueries({ queryKey: ["mobile", "my-reviews"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const update = useMutation({
    mutationFn: () => putApi<Review, { rating: number; comment: string }>(`/reviews/${editingReview?.foodItemId != null ? "food-item" : "kitchen"}/${editingReview?.id}`, { rating, comment: comment.trim() }),
    onSuccess: async () => { setEditingReview(null); setMessage("Review updated."); await client.invalidateQueries({ queryKey: ["mobile", "my-reviews"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: (review: Review) => deleteApi<void>(`/reviews/${review.foodItemId != null ? "food-item" : "kitchen"}/${review.id}`),
    onSuccess: async () => { setMessage("Review deleted."); await client.invalidateQueries({ queryKey: ["mobile", "my-reviews"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const eligible = (orders.data?.content || []).filter((order) => order.status === "DELIVERED");
  const selectedOrder = eligible.find((order) => order.id === orderId);
  function startEdit(review: Review) {
    setEditingReview(review); setReviewType(review.foodItemId != null ? "FOOD_ITEM" : "KITCHEN"); setFoodItemId(review.foodItemId ?? null); setRating(review.rating); setComment(review.comment || ""); setOrderId(review.orderId); setMessage("");
  }
  function cancelEdit() { setEditingReview(null); setOrderId(null); setFoodItemId(null); setComment(""); setRating(5); }
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Reviews</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.form}>
          <Text style={styles.section}>{editingReview ? "Edit your review" : "Rate your experience"}</Text>
          {!editingReview ? <View style={styles.typeRow}><Pressable onPress={() => { setReviewType("KITCHEN"); setFoodItemId(null); }} style={[styles.type, reviewType === "KITCHEN" && styles.typeActive]}><Text style={[styles.typeText, reviewType === "KITCHEN" && styles.typeTextActive]}>Kitchen</Text></Pressable><Pressable onPress={() => setReviewType("FOOD_ITEM")} style={[styles.type, reviewType === "FOOD_ITEM" && styles.typeActive]}><Text style={[styles.typeText, reviewType === "FOOD_ITEM" && styles.typeTextActive]}>Food item</Text></Pressable></View> : null}
          <Text style={styles.label}>Choose a delivered order</Text>
          {eligible.map((order) => <Pressable key={order.id} onPress={() => { setOrderId(order.id); setFoodItemId(null); }} style={[styles.option, orderId === order.id && styles.selected]}><Text style={styles.optionText}>{order.orderNumber}</Text></Pressable>)}
          {eligible.length === 0 ? <Text style={styles.meta}>Delivered orders will appear here when they're ready for review.</Text> : null}
          {reviewType === "FOOD_ITEM" && selectedOrder ? <><Text style={styles.label}>Choose food item</Text>{selectedOrder.items?.map((item) => <Pressable key={item.foodItemId} onPress={() => setFoodItemId(item.foodItemId)} style={[styles.option, foodItemId === item.foodItemId && styles.selected]}><Text style={styles.optionText}>{item.foodName}</Text></Pressable>)}</> : null}
          <Text style={styles.label}>Rating</Text>
          <View style={styles.stars}>{[1,2,3,4,5].map((value) => <Pressable key={value} onPress={() => setRating(value)}><Text style={[styles.star, value <= rating && styles.starActive]}>★</Text></Pressable>)}</View>
          <TextInput value={comment} onChangeText={setComment} placeholder="Share your feedback (optional)" placeholderTextColor="#94A3B8" multiline style={styles.textarea} />
          <Pressable disabled={(!editingReview && (!orderId || (reviewType === "FOOD_ITEM" && !foodItemId))) || create.isPending || update.isPending} onPress={() => editingReview ? update.mutate() : create.mutate()} style={styles.primary}>{create.isPending || update.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>{editingReview ? "Save changes" : "Submit review"}</Text>}</Pressable>
          {editingReview ? <Pressable onPress={cancelEdit} style={styles.cancel}><Text style={styles.cancelText}>Cancel editing</Text></Pressable> : null}
          {!!message && <Text style={styles.message}>{message}</Text>}
        </View>
        <Text style={styles.section}>Your reviews</Text>
        {reviews.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {reviews.error ? <Text style={styles.error}>{getApiErrorMessage(reviews.error)}</Text> : null}
        {reviews.data?.content.map((review) => <View key={review.id} style={styles.card}><Text style={styles.name}>{review.foodItemName || review.kitchenName || "TS Kitchen"} · {"★".repeat(review.rating)}</Text><Text style={styles.meta}>{review.foodItemId != null ? "Food item" : "Kitchen"} · Order #{review.orderId} · {new Date(review.createdAt).toLocaleDateString("en-IN")}</Text><Text style={styles.meta}>{review.comment}</Text><View style={styles.actions}><Pressable onPress={() => startEdit(review)}><Text style={styles.action}>Edit</Text></Pressable><Pressable onPress={() => remove.mutate(review)}><Text style={styles.delete}>Delete</Text></Pressable></View></View>)}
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
  typeRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  type: { backgroundColor: "#F1F5F9", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9 },
  typeActive: { backgroundColor: "#EA580C" },
  typeText: { color: "#475569", fontSize: 10, fontWeight: "800" },
  typeTextActive: { color: "#FFFFFF" },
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
  cancel: { alignItems: "center", padding: 10 },
  cancelText: { color: "#64748B", fontSize: 10, fontWeight: "800" },
  message: { color: "#C2410C", fontSize: 10, marginTop: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 12 },
  meta: { color: "#64748B", fontSize: 10, marginTop: 6 },
  actions: { flexDirection: "row", gap: 16, marginTop: 10 },
  action: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  delete: { color: "#B91C1C", fontSize: 10, fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});