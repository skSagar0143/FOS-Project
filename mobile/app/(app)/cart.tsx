import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { deleteApi, getApi, getApiErrorMessage, patchApi } from "@/services/api";

interface CartItem { id: number; foodItemId: number; foodItemName: string; imageUrl?: string; unitPrice: number; quantity: number; totalPrice: number; }
interface Cart { cartId: number; items: CartItem[]; totalItems: number; subtotal: number; }

const money = (value: number) => `₹${Number(value || 0).toFixed(2)}`;

export default function CartScreen() {
  const queryClient = useQueryClient();
  const cartQuery = useQuery({ queryKey: ["mobile", "cart"], queryFn: () => getApi<Cart>("/customers/cart") });
  const updateMutation = useMutation({
    mutationFn: ({ id, quantity }: { id: number; quantity: number }) => patchApi<Cart, { quantity: number }>(`/customers/cart/items/${id}`, { quantity }),
    onSuccess: (cart) => queryClient.setQueryData(["mobile", "cart"], cart),
  });
  const removeMutation = useMutation({
    mutationFn: (id: number) => deleteApi<Cart>(`/customers/cart/items/${id}`),
    onSuccess: (cart) => queryClient.setQueryData(["mobile", "cart"], cart),
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable>
        <Text style={styles.title}>Your cart</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {cartQuery.isLoading ? <View style={styles.state}><ActivityIndicator color="#EA580C" /><Text style={styles.muted}>Loading cart…</Text></View> : null}
        {cartQuery.error ? <View style={styles.empty}><Text style={styles.itemTitle}>Could not load your cart</Text><Text style={styles.muted}>{getApiErrorMessage(cartQuery.error)}</Text><Pressable onPress={() => void cartQuery.refetch()}><Text style={styles.actionText}>Try again</Text></Pressable></View> : null}
        {cartQuery.data && cartQuery.data.items.length === 0 ? (
          <View style={styles.empty}><Text style={styles.emptyIcon}>🛒</Text><Text style={styles.itemTitle}>Your cart is empty</Text><Text style={styles.muted}>Explore the menu and add something delicious.</Text><Pressable onPress={() => router.replace("/menu")} style={styles.primary}><Text style={styles.primaryText}>Browse menu</Text></Pressable></View>
        ) : null}
        {cartQuery.data?.items.map((item) => (
          <View key={item.id} style={styles.item}>
            {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.image} /> : <View style={[styles.image, styles.imageFallback]}><Text style={{ fontSize: 27 }}>🍛</Text></View>}
            <View style={styles.itemBody}>
              <Text style={styles.itemTitle}>{item.foodItemName}</Text>
              <Text style={styles.muted}>{money(item.unitPrice)} each</Text>
              <View style={styles.row}>
                <View style={styles.quantity}>
                  <Pressable disabled={updateMutation.isPending || item.quantity <= 1} onPress={() => updateMutation.mutate({ id: item.id, quantity: item.quantity - 1 })} style={styles.quantityButton}><Text style={styles.quantityText}>−</Text></Pressable>
                  <Text style={styles.quantityValue}>{item.quantity}</Text>
                  <Pressable disabled={updateMutation.isPending} onPress={() => updateMutation.mutate({ id: item.id, quantity: item.quantity + 1 })} style={styles.quantityButton}><Text style={styles.quantityText}>+</Text></Pressable>
                </View>
                <Text style={styles.itemPrice}>{money(item.totalPrice)}</Text>
              </View>
              <Pressable disabled={removeMutation.isPending} onPress={() => removeMutation.mutate(item.id)}><Text style={styles.remove}>Remove</Text></Pressable>
            </View>
          </View>
        ))}
        {!!(updateMutation.error || removeMutation.error) && <Text style={styles.error}>{getApiErrorMessage(updateMutation.error || removeMutation.error)}</Text>}
        {!!cartQuery.data?.items.length && (
          <View style={styles.summary}>
            <View style={styles.row}><Text style={styles.summaryLabel}>Items ({cartQuery.data.totalItems})</Text><Text style={styles.summaryValue}>{money(cartQuery.data.subtotal)}</Text></View>
            <View style={[styles.row, { marginTop: 10 }]}><Text style={styles.totalLabel}>Subtotal</Text><Text style={styles.totalValue}>{money(cartQuery.data.subtotal)}</Text></View>
            <Text style={styles.muted}>Delivery fee and applicable taxes are calculated at checkout.</Text>
            <Pressable onPress={() => router.push("/checkout")} style={styles.primary}><Text style={styles.primaryText}>Continue to checkout</Text></Pressable>
          </View>
        )}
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
  content: { padding: 18, paddingBottom: 42 },
  state: { alignItems: "center", padding: 30, gap: 10 },
  muted: { color: "#64748B", fontSize: 12, lineHeight: 18, marginTop: 5 },
  empty: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 24, alignItems: "center", borderWidth: 1, borderColor: "#E2E8F0" },
  emptyIcon: { fontSize: 38, marginBottom: 10 },
  item: { flexDirection: "row", gap: 12, backgroundColor: "#FFFFFF", borderRadius: 17, padding: 12, borderWidth: 1, borderColor: "#E2E8F0", marginBottom: 11 },
  image: { width: 92, height: 92, borderRadius: 12, backgroundColor: "#F1F5F9" },
  imageFallback: { alignItems: "center", justifyContent: "center" },
  itemBody: { flex: 1 },
  itemTitle: { color: "#0F172A", fontWeight: "800", fontSize: 14 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  quantity: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  quantityButton: { width: 28, height: 28, borderRadius: 9, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  quantityText: { color: "#C2410C", fontWeight: "900", fontSize: 17 },
  quantityValue: { color: "#0F172A", fontWeight: "800" },
  itemPrice: { color: "#0F172A", fontWeight: "900", marginTop: 10 },
  remove: { color: "#DC2626", fontWeight: "700", fontSize: 11, marginTop: 9 },
  summary: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 18, marginTop: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  summaryLabel: { color: "#64748B", fontSize: 13 },
  summaryValue: { color: "#0F172A", fontWeight: "700" },
  totalLabel: { color: "#0F172A", fontSize: 15, fontWeight: "900" },
  totalValue: { color: "#0F172A", fontSize: 17, fontWeight: "900" },
  primary: { backgroundColor: "#EA580C", borderRadius: 13, height: 50, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, marginTop: 18, width: "100%" },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 14 },
  actionText: { color: "#C2410C", fontWeight: "800", marginTop: 14 },
  error: { color: "#B91C1C", fontSize: 12, marginTop: 10 },
});