import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { deleteApi, getApi, getApiErrorMessage, postApi } from "@/services/api";
import RazorpayCheckout from "react-native-razorpay";
import { useAuthStore } from "@/stores/auth-store";

interface Order { id: number; orderNumber: string; status: string; paymentMethod: string; paymentStatus: string; totalAmount: number; subtotal: number; deliveryFee: number; discountAmount: number; }
interface OnlinePayment { paymentId: number; orderId: number; orderNumber: string; razorpayOrderId: string; razorpayKeyId: string; amount: number; currency: string; }
interface Tracking {
  orderNumber: string; currentStatus: string; statusHistory: { status: string; description?: string; changedAt?: string; createdAt?: string }[];
  kitchenName: string; deliveryAddress: string; deliveryPersonName?: string; deliveryPersonPhone?: string;
  currentDriverLatitude?: number; currentDriverLongitude?: number; locationUpdatedAt?: string;
  kitchenLatitude?: number; kitchenLongitude?: number; deliveryLatitude?: number; deliveryLongitude?: number;
  active: boolean;
}

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [message, setMessage] = useState("");
  const orderQuery = useQuery({ queryKey: ["mobile", "order", orderId], queryFn: () => getApi<Order>(`/customers/orders/${orderId}`), enabled: Number.isFinite(orderId) });
  const trackingQuery = useQuery({
    queryKey: ["mobile", "order-tracking", orderId],
    queryFn: () => getApi<Tracking>(`/customers/orders/${orderId}/tracking`),
    enabled: Number.isFinite(orderId),
    refetchInterval: (query) => query.state.data?.active ? 12_000 : false,
  });
  const cancelMutation = useMutation({
    mutationFn: () => deleteApi<Order>(`/customers/orders/${orderId}/cancel`),
    onSuccess: async () => {
      setMessage("Order cancelled.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["mobile", "order", orderId] }),
        queryClient.invalidateQueries({ queryKey: ["mobile", "order-tracking", orderId] }),
        queryClient.invalidateQueries({ queryKey: ["mobile", "customer-orders"] }),
      ]);
    },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const retryPayment = useMutation({
    mutationFn: async () => {
      const payment = await postApi<OnlinePayment>(`/customers/payments/orders/${orderId}/online`);
      const result = await RazorpayCheckout.open({
        name: "TS Kitchen",
        description: `Payment for order ${payment.orderNumber}`,
        currency: payment.currency || "INR",
        key: payment.razorpayKeyId,
        amount: String(Math.round(Number(payment.amount) * 100)),
        order_id: payment.razorpayOrderId,
        prefill: { name: user?.fullName || "", email: user?.email || "", contact: user?.phone || "" },
        theme: { color: "#EA580C" },
      });
      return postApi(`/customers/payments/verify`, {
        razorpayOrderId: payment.razorpayOrderId,
        razorpayPaymentId: result.razorpay_payment_id,
        razorpaySignature: result.razorpay_signature,
      });
    },
    onSuccess: async () => {
      setMessage("Payment verified successfully.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["mobile", "order", orderId] }),
        queryClient.invalidateQueries({ queryKey: ["mobile", "order-tracking", orderId] }),
        queryClient.invalidateQueries({ queryKey: ["mobile", "customer-payments"] }),
      ]);
    },
    onError: (error) => setMessage(getApiErrorMessage(error, "Payment could not be completed. You can retry again.")),
  });
  const reorderMutation = useMutation({
    mutationFn: () => postApi<unknown>(`/customers/orders/${orderId}/reorder`),
    onSuccess: () => router.push("/cart"),
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });

  const tracking = trackingQuery.data;
  const mapPoints = useMemo(() => {
    const points = [
      tracking?.currentDriverLatitude != null && tracking.currentDriverLongitude != null
        ? { latitude: tracking.currentDriverLatitude, longitude: tracking.currentDriverLongitude } : null,
      tracking?.deliveryLatitude != null && tracking.deliveryLongitude != null
        ? { latitude: tracking.deliveryLatitude, longitude: tracking.deliveryLongitude } : null,
      tracking?.kitchenLatitude != null && tracking.kitchenLongitude != null
        ? { latitude: tracking.kitchenLatitude, longitude: tracking.kitchenLongitude } : null,
    ].filter((point): point is { latitude: number; longitude: number } => Boolean(point));
    return points;
  }, [tracking]);

  useEffect(() => {
    if (tracking?.currentStatus === "DELIVERED" || tracking?.currentStatus === "CANCELLED") {
      void queryClient.invalidateQueries({ queryKey: ["mobile", "customer-orders"] });
    }
  }, [tracking?.currentStatus, queryClient]);

  const order = orderQuery.data;
  const mapRegion = useMemo(() => {
    if (!mapPoints.length) return undefined;
    const latitudes = mapPoints.map((point) => point.latitude);
    const longitudes = mapPoints.map((point) => point.longitude);
    const minLatitude = Math.min(...latitudes);
    const maxLatitude = Math.max(...latitudes);
    const minLongitude = Math.min(...longitudes);
    const maxLongitude = Math.max(...longitudes);
    return {
      latitude: (minLatitude + maxLatitude) / 2,
      longitude: (minLongitude + maxLongitude) / 2,
      latitudeDelta: Math.max(0.02, (maxLatitude - minLatitude) * 1.7),
      longitudeDelta: Math.max(0.02, (maxLongitude - minLongitude) * 1.7),
    };
  }, [mapPoints]);
  const driverPoint = tracking?.currentDriverLatitude != null && tracking.currentDriverLongitude != null
    ? { latitude: tracking.currentDriverLatitude, longitude: tracking.currentDriverLongitude } : null;
  const deliveryPoint = tracking?.deliveryLatitude != null && tracking.deliveryLongitude != null
    ? { latitude: tracking.deliveryLatitude, longitude: tracking.deliveryLongitude } : null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Order tracking</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {(orderQuery.isLoading || trackingQuery.isLoading) ? <ActivityIndicator size="large" color="#EA580C" /> : null}
        {(orderQuery.error || trackingQuery.error) ? <View style={styles.card}><Text style={styles.error}>{getApiErrorMessage(orderQuery.error || trackingQuery.error)}</Text></View> : null}
        {order && tracking ? (
          <>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>ORDER {order.orderNumber}</Text>
              <Text style={styles.status}>{tracking.currentStatus.replaceAll("_", " ")}</Text>
              <Text style={styles.heroSub}>From {tracking.kitchenName}</Text>
            </View>
            {mapPoints.length > 0 ? (
              <View style={styles.mapCard}>
                <Text style={styles.section}>Delivery map</Text>
                <MapView provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined} style={styles.map} initialRegion={mapRegion!}>
                  {tracking.kitchenLatitude != null && tracking.kitchenLongitude != null ? <Marker coordinate={{ latitude: tracking.kitchenLatitude, longitude: tracking.kitchenLongitude }} title="TS Kitchen" pinColor="#EA580C" /> : null}
                  {driverPoint ? <Marker coordinate={driverPoint} title="Delivery partner" description="Latest shared location" pinColor="#2563EB" /> : null}
                  {deliveryPoint ? <Marker coordinate={deliveryPoint} title="Delivery address" pinColor="#16A34A" /> : null}
                </MapView>
                {tracking.locationUpdatedAt ? <Text style={styles.muted}>Driver location updated {new Date(tracking.locationUpdatedAt).toLocaleTimeString("en-IN")}</Text> : <Text style={styles.muted}>Live driver location appears after the delivery partner picks up your order and shares location.</Text>}
                <Pressable onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(tracking.deliveryAddress)}`)}><Text style={styles.action}>Open delivery address in Maps</Text></Pressable>
              </View>
            ) : <View style={styles.card}><Text style={styles.section}>Delivery map</Text><Text style={styles.muted}>Map coordinates will appear when the address and driver location are available.</Text></View>}
            <View style={styles.card}>
              <Text style={styles.section}>Delivery details</Text>
              <Text style={styles.body}>{tracking.deliveryAddress}</Text>
              {tracking.deliveryPersonName ? <Text style={styles.body}>Delivery partner: {tracking.deliveryPersonName}</Text> : null}
              {tracking.deliveryPersonPhone ? <Pressable onPress={() => Linking.openURL(`tel:${tracking.deliveryPersonPhone}`)}><Text style={styles.action}>Call delivery partner · {tracking.deliveryPersonPhone}</Text></Pressable> : null}
            </View>
            <View style={styles.card}>
              <Text style={styles.section}>Order timeline</Text>
              {tracking.statusHistory?.map((item, index) => <View key={index} style={styles.timelineRow}><View style={styles.timelineDot} /><View style={{ flex: 1 }}><Text style={styles.body}>{(item.status || "").replaceAll("_", " ")}</Text>{item.description ? <Text style={styles.muted}>{item.description}</Text> : null}{item.changedAt || item.createdAt ? <Text style={styles.muted}>{new Date(item.changedAt || item.createdAt!).toLocaleString("en-IN")}</Text> : null}</View></View>)}
            </View>
            <View style={styles.card}>
              <Text style={styles.section}>Payment summary</Text>
              <Row label="Subtotal" value={order.subtotal} />
              <Row label="Delivery fee" value={order.deliveryFee} />
              <Row label="Discount" value={order.discountAmount} />
              <Row label="Total" value={order.totalAmount} strong />
              <Text style={styles.muted}>{order.paymentMethod} · {order.paymentStatus}</Text>
            </View>
            {!!message && <Text style={styles.action}>{message}</Text>}
            {order.status === "PLACED" && order.paymentMethod === "ONLINE" && order.paymentStatus === "PENDING" ? <Pressable disabled={retryPayment.isPending} onPress={() => retryPayment.mutate()} style={styles.primary}><Text style={styles.primaryText}>{retryPayment.isPending ? "Opening secure checkout…" : "Retry online payment"}</Text></Pressable> : null}
            {order.status === "PLACED" ? <Pressable disabled={cancelMutation.isPending} onPress={() => cancelMutation.mutate()} style={styles.danger}><Text style={styles.dangerText}>{cancelMutation.isPending ? "Cancelling…" : "Cancel order"}</Text></Pressable> : null}
            <Pressable disabled={reorderMutation.isPending} onPress={() => reorderMutation.mutate()} style={styles.primary}><Text style={styles.primaryText}>{reorderMutation.isPending ? "Adding items…" : "Reorder these items"}</Text></Pressable>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, strong }: { label: string; value?: number; strong?: boolean }) {
  return <View style={styles.summaryRow}><Text style={strong ? styles.strong : styles.muted}>{label}</Text><Text style={strong ? styles.strong : styles.body}>₹{Number(value || 0).toFixed(2)}</Text></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 45, gap: 12 },
  hero: { backgroundColor: "#111827", borderRadius: 18, padding: 19 },
  eyebrow: { color: "#FDBA74", fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },
  status: { color: "#FFFFFF", fontSize: 23, fontWeight: "900", marginTop: 8 },
  heroSub: { color: "#CBD5E1", fontSize: 12, marginTop: 6 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0" },
  mapCard: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  map: { height: 230, borderRadius: 12, marginTop: 10 },
  section: { color: "#0F172A", fontSize: 15, fontWeight: "900", marginBottom: 9 },
  body: { color: "#334155", fontSize: 12, lineHeight: 19, marginTop: 5 },
  muted: { color: "#64748B", fontSize: 11, lineHeight: 17, marginTop: 6 },
  action: { color: "#C2410C", fontSize: 12, fontWeight: "800", marginTop: 10 },
  timelineRow: { flexDirection: "row", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderColor: "#F1F5F9" },
  timelineDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#EA580C", marginTop: 5 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 5 },
  strong: { color: "#0F172A", fontSize: 14, fontWeight: "900" },
  primary: { backgroundColor: "#EA580C", borderRadius: 12, padding: 15, alignItems: "center" },
  primaryText: { color: "#FFFFFF", fontWeight: "900" },
  danger: { backgroundColor: "#FEF2F2", borderRadius: 12, padding: 15, alignItems: "center" },
  dangerText: { color: "#B91C1C", fontWeight: "900" },
  error: { color: "#B91C1C", fontSize: 12 },
});