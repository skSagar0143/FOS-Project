import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi } from "@/services/api";
import RazorpayCheckout from "react-native-razorpay";
import { useAuthStore } from "@/stores/auth-store";
import { requestCurrentLocation, reverseGeocodeCoordinates } from "@/services/location";

interface Address {
  id: number; addressType: string; fullName: string; phone: string; addressLine1: string;
  addressLine2?: string; landmark?: string; city: string; state: string; pincode: string;
  defaultAddress?: boolean; latitude?: number; longitude?: number;
}
interface AddressPayload {
  addressType: "HOME" | "WORK" | "OTHER"; fullName: string; phone: string;
  addressLine1: string; addressLine2?: string; landmark?: string; city: string; state: string;
  pincode: string; defaultAddress: boolean; latitude?: number; longitude?: number;
}
interface Cart { totalItems: number; subtotal: number; }
interface Kitchen { id: number; kitchenName: string; }
interface CouponValidation { valid: boolean; message: string; couponCode?: string; subtotal: number; discountAmount: number; payableAmount: number; }
interface Order { id: number; orderNumber: string; status: string; totalAmount: number; }
interface OnlinePayment { paymentId: number; orderId: number; orderNumber: string; razorpayOrderId: string; razorpayKeyId: string; amount: number; currency: string; }

const blankAddress: AddressPayload = {
  addressType: "HOME", fullName: "", phone: "", addressLine1: "", addressLine2: "",
  landmark: "", city: "", state: "", pincode: "", defaultAddress: true,
};

export default function CheckoutScreen() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "ONLINE">("COD");
  const [pendingOrderId, setPendingOrderId] = useState<number | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<number | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [address, setAddress] = useState<AddressPayload>(blankAddress);
  const [note, setNote] = useState("");
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [error, setError] = useState("");
  const [couponCode, setCouponCode] = useState("");

  const cartQuery = useQuery({ queryKey: ["mobile", "cart"], queryFn: () => getApi<Cart>("/customers/cart") });
  const addressesQuery = useQuery({ queryKey: ["mobile", "addresses"], queryFn: () => getApi<Address[]>("/customers/addresses") });
  const kitchenQuery = useQuery({ queryKey: ["mobile", "public-kitchen"], queryFn: () => getApi<Kitchen[]>("/kitchen") });

  const couponValidation = useMutation({
    mutationFn: () => postApi<CouponValidation, { code: string }>(`/coupons/validate?subtotal=${cartQuery.data?.subtotal || 0}&kitchenId=${kitchenQuery.data?.[0]?.id}`, { code: couponCode.trim() }),
  });

  const createAddress = useMutation({
    mutationFn: (payload: AddressPayload) => postApi<Address, AddressPayload>("/customers/addresses", payload),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ["mobile", "addresses"] });
      setSelectedAddress(created.id);
      setShowAddressForm(false);
      setAddress(blankAddress);
    },
    onError: (cause) => setError(getApiErrorMessage(cause)),
  });

  const placeOrder = useMutation({
    mutationFn: async (payload: { addressId: number; paymentMethod: "COD" | "ONLINE"; customerNote: string; couponCode?: string }) => {
      const order = await postApi<Order, typeof payload>("/customers/orders", payload);
      setPendingOrderId(order.id);
      if (payload.paymentMethod === "ONLINE") {
        const payment = await postApi<OnlinePayment>(`/customers/payments/orders/${order.id}/online`);
        const result = await RazorpayCheckout.open({
          name: "TS Kitchen",
          description: `Payment for order ${order.orderNumber}`,
          currency: payment.currency || "INR",
          key: payment.razorpayKeyId,
          amount: String(Math.round(Number(payment.amount) * 100)),
          order_id: payment.razorpayOrderId,
          prefill: {
            name: user?.fullName || "",
            email: user?.email || "",
            contact: user?.phone || "",
          },
          theme: { color: "#EA580C" },
        });
        await postApi("/customers/payments/verify", {
          razorpayOrderId: payment.razorpayOrderId,
          razorpayPaymentId: result.razorpay_payment_id,
          razorpaySignature: result.razorpay_signature,
        });
      }
      return order;
    },
    onSuccess: async (order) => {
      await queryClient.invalidateQueries({ queryKey: ["mobile", "cart"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile", "customer-orders-preview"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile", "customer-orders"] });
      router.replace({ pathname: "/order/[id]", params: { id: String(order.id) } });
    },
    onError: (cause) => setError(getApiErrorMessage(cause, "Payment did not complete. Your order may remain pending; open it from My Orders to retry payment.")),
  });

  const addresses = addressesQuery.data || [];
  const activeAddressId = selectedAddress ?? addresses.find((item) => item.defaultAddress)?.id ?? addresses[0]?.id ?? null;

  async function fillCurrentLocation() {
    setLocationBusy(true);
    setLocationMessage("");
    try {
      const result = await requestCurrentLocation();
      if (!result.granted) {
        setLocationMessage(result.message);
        return;
      }
      const formatted = await reverseGeocodeCoordinates(result.coordinates);
      setAddress((current) => ({
        ...current,
        addressLine1: formatted || current.addressLine1,
        latitude: result.coordinates.latitude,
        longitude: result.coordinates.longitude,
      }));
      setLocationMessage("Current coordinates added. Please review and complete your address.");
    } catch (cause) {
      setLocationMessage(getApiErrorMessage(cause, "Could not read your location."));
    } finally {
      setLocationBusy(false);
    }
  }

  function updateAddress<K extends keyof AddressPayload>(key: K, value: AddressPayload[K]) {
    setAddress((current) => ({ ...current, [key]: value }));
  }

  function submitAddress() {
    setError("");
    if (!address.fullName.trim() || !/^[0-9]{10}$/.test(address.phone) ||
      !address.addressLine1.trim() || !address.city.trim() || !address.state.trim() || !/^[0-9]{6}$/.test(address.pincode)) {
      setError("Complete the name, 10-digit phone, address, city, state and 6-digit PIN code.");
      return;
    }
    createAddress.mutate(address);
  }

  function submitOrder() {
    setError("");
    if (!activeAddressId) {
      setError("Add or select a delivery address first.");
      return;
    }
    if (couponCode.trim() && !couponValidation.data?.valid) {
      setError("Validate your coupon or remove the coupon code before placing the order.");
      return;
    }
    setPendingOrderId(null);
    placeOrder.mutate({ addressId: activeAddressId, paymentMethod, customerNote: note.trim(), couponCode: couponValidation.data?.valid ? couponValidation.data.couponCode : undefined });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Checkout</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Delivery address</Text>
        {addressesQuery.isLoading ? <ActivityIndicator color="#EA580C" /> : addresses.map((item) => (
          <Pressable key={item.id} onPress={() => setSelectedAddress(item.id)} style={[styles.addressCard, activeAddressId === item.id && styles.addressSelected]}>
            <View style={styles.addressTop}><Text style={styles.addressType}>{item.addressType}</Text>{item.defaultAddress ? <Text style={styles.defaultTag}>DEFAULT</Text> : null}</View>
            <Text style={styles.addressName}>{item.fullName} · {item.phone}</Text>
            <Text style={styles.muted}>{[item.addressLine1, item.addressLine2, item.landmark, item.city, item.state, item.pincode].filter(Boolean).join(", ")}</Text>
            <Text style={styles.selectText}>{activeAddressId === item.id ? "Selected" : "Deliver here"}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setShowAddressForm((value) => !value)} style={styles.secondary}><Text style={styles.secondaryText}>{showAddressForm ? "Close address form" : "+ Add a new address"}</Text></Pressable>

        {showAddressForm ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>New delivery address</Text>
            <Pressable onPress={fillCurrentLocation} disabled={locationBusy} style={styles.gpsButton}>{locationBusy ? <ActivityIndicator color="#C2410C" /> : <Text style={styles.secondaryText}>Use current GPS location</Text>}</Pressable>
            {!!locationMessage && <Text style={styles.locationMessage}>{locationMessage}</Text>}
            <Text style={styles.label}>Address type</Text>
            <View style={styles.typeRow}>{(["HOME", "WORK", "OTHER"] as const).map((type) => <Pressable key={type} onPress={() => updateAddress("addressType", type)} style={[styles.typeOption, address.addressType === type && styles.typeSelected]}><Text style={[styles.typeText, address.addressType === type && styles.typeTextSelected]}>{type}</Text></Pressable>)}</View>
            <Field label="Full name" value={address.fullName} onChangeText={(v) => updateAddress("fullName", v)} />
            <Field label="10-digit phone" value={address.phone} keyboardType="phone-pad" onChangeText={(v) => updateAddress("phone", v.replace(/\D/g, "").slice(0, 10))} />
            <Field label="Address line 1" value={address.addressLine1} onChangeText={(v) => updateAddress("addressLine1", v)} />
            <Field label="Address line 2 (optional)" value={address.addressLine2 || ""} onChangeText={(v) => updateAddress("addressLine2", v)} />
            <Field label="Landmark (optional)" value={address.landmark || ""} onChangeText={(v) => updateAddress("landmark", v)} />
            <Field label="City" value={address.city} onChangeText={(v) => updateAddress("city", v)} />
            <Field label="State" value={address.state} onChangeText={(v) => updateAddress("state", v)} />
            <Field label="6-digit PIN code" value={address.pincode} keyboardType="number-pad" onChangeText={(v) => updateAddress("pincode", v.replace(/\D/g, "").slice(0, 6))} />
            <Pressable disabled={createAddress.isPending} onPress={submitAddress} style={styles.primary}>{createAddress.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Save address</Text>}</Pressable>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Coupon code</Text>
        <View style={styles.couponRow}>
          <TextInput value={couponCode} onChangeText={(value) => { setCouponCode(value.toUpperCase()); couponValidation.reset(); }} placeholder="Enter coupon code" placeholderTextColor="#94A3B8" autoCapitalize="characters" style={styles.couponInput} />
          <Pressable disabled={!couponCode.trim() || couponValidation.isPending || !cartQuery.data?.subtotal || !kitchenQuery.data?.[0]?.id} onPress={() => couponValidation.mutate()} style={styles.couponButton}>{couponValidation.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Apply</Text>}</Pressable>
        </View>
        {couponValidation.data ? <Text style={[styles.couponMessage, !couponValidation.data.valid && styles.error]}>{couponValidation.data.message}{couponValidation.data.valid ? ` · You save ₹${Number(couponValidation.data.discountAmount).toFixed(2)}` : ""}</Text> : null}
        {!!couponValidation.error && <Text style={styles.error}>{getApiErrorMessage(couponValidation.error)}</Text>}
        <Text style={styles.sectionTitle}>Payment method</Text>
        <Pressable onPress={() => setPaymentMethod("COD")} style={[styles.addressCard, paymentMethod === "COD" && styles.addressSelected]}><Text style={styles.addressName}>Cash on Delivery</Text><Text style={styles.muted}>Pay when your order arrives.</Text>{paymentMethod === "COD" ? <Text style={styles.defaultTag}>SELECTED</Text> : null}</Pressable>
        <Pressable onPress={() => setPaymentMethod("ONLINE")} style={[styles.addressCard, paymentMethod === "ONLINE" && styles.addressSelected]}><Text style={styles.addressName}>Pay Online</Text><Text style={styles.muted}>UPI, cards and supported methods through Razorpay.</Text>{paymentMethod === "ONLINE" ? <Text style={styles.defaultTag}>SELECTED</Text> : null}</Pressable>
        <Text style={styles.sectionTitle}>Order note (optional)</Text>
        <TextInput value={note} onChangeText={setNote} placeholder="Any delivery or preparation instructions" placeholderTextColor="#94A3B8" multiline style={styles.noteInput} maxLength={500} />
        <View style={styles.summary}>
          <View style={styles.row}><Text style={styles.muted}>Items ({cartQuery.data?.totalItems || 0})</Text><Text style={styles.value}>₹{Number(cartQuery.data?.subtotal || 0).toFixed(2)}</Text></View>
          {couponValidation.data?.valid ? <View style={styles.row}><Text style={styles.muted}>Coupon discount</Text><Text style={styles.discount}>−₹{Number(couponValidation.data.discountAmount).toFixed(2)}</Text></View> : null}
          {couponValidation.data?.valid ? <View style={styles.row}><Text style={styles.totalLabel}>Payable before delivery/tax</Text><Text style={styles.totalValue}>₹{Number(couponValidation.data.payableAmount).toFixed(2)}</Text></View> : null}
          <Text style={styles.muted}>Delivery fee and taxes are calculated by the server when the order is placed.</Text>
          <Pressable disabled={placeOrder.isPending || !cartQuery.data?.totalItems} onPress={submitOrder} style={styles.primary}>{placeOrder.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>{paymentMethod === "COD" ? "Place COD order" : "Place order & pay online"}</Text>}</Pressable>
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        {!!pendingOrderId && !!error && <Pressable onPress={() => router.replace({ pathname: "/order/[id]", params: { id: String(pendingOrderId) } })} style={styles.secondary}><Text style={styles.secondaryText}>Open order to retry payment</Text></Pressable>}
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value, onChangeText, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; keyboardType?: "default" | "phone-pad" | "number-pad" }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} keyboardType={keyboardType || "default"} placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 48 },
  sectionTitle: { color: "#0F172A", fontSize: 17, fontWeight: "900", marginTop: 14, marginBottom: 11 },
  addressCard: { backgroundColor: "#FFFFFF", borderRadius: 15, borderWidth: 1, borderColor: "#E2E8F0", padding: 15, marginBottom: 10 },
  addressSelected: { borderColor: "#EA580C", borderWidth: 2 },
  addressTop: { flexDirection: "row", justifyContent: "space-between" },
  addressType: { color: "#C2410C", fontWeight: "900", fontSize: 11 },
  defaultTag: { color: "#15803D", fontWeight: "900", fontSize: 9, marginTop: 7 },
  addressName: { color: "#0F172A", fontWeight: "800", fontSize: 13, marginTop: 7 },
  muted: { color: "#64748B", fontSize: 11, lineHeight: 17, marginTop: 5 },
  selectText: { color: "#C2410C", fontWeight: "800", fontSize: 11, marginTop: 9 },
  secondary: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: "#FDBA74", alignItems: "center", justifyContent: "center", backgroundColor: "#FFF7ED", marginBottom: 12 },
  secondaryText: { color: "#C2410C", fontWeight: "800", fontSize: 12 },
  form: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 15, marginVertical: 10, borderWidth: 1, borderColor: "#E2E8F0" },
  formTitle: { color: "#0F172A", fontWeight: "900", fontSize: 15, marginBottom: 10 },
  gpsButton: { height: 42, borderRadius: 10, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center", marginBottom: 8 },
  locationMessage: { color: "#64748B", fontSize: 11, lineHeight: 16, marginBottom: 8 },
  typeRow: { flexDirection: "row", gap: 8, marginBottom: 9 },
  typeOption: { borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  typeSelected: { backgroundColor: "#EA580C", borderColor: "#EA580C" },
  typeText: { color: "#475569", fontWeight: "700", fontSize: 10 },
  typeTextSelected: { color: "#FFFFFF" },
  field: { marginTop: 9 },
  label: { color: "#334155", fontSize: 11, fontWeight: "800", marginBottom: 6 },
  input: { height: 44, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 12, color: "#0F172A", backgroundColor: "#F8FAFC", fontSize: 13 },
  noteInput: { minHeight: 78, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, padding: 12, color: "#0F172A", backgroundColor: "#FFFFFF", textAlignVertical: "top" },
  couponRow: { flexDirection: "row", gap: 8 },
  couponInput: { flex: 1, height: 45, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 12, color: "#0F172A", backgroundColor: "#FFFFFF" },
  couponButton: { minWidth: 84, height: 45, borderRadius: 10, backgroundColor: "#EA580C", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  couponMessage: { color: "#15803D", fontSize: 11, marginTop: 7 },
  discount: { color: "#15803D", fontWeight: "900" },
  totalLabel: { color: "#0F172A", fontWeight: "900", fontSize: 12 },
  totalValue: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  summary: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0", marginTop: 15 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  value: { color: "#0F172A", fontWeight: "900" },
  primary: { height: 49, backgroundColor: "#EA580C", borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 14 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 13 },
  error: { color: "#B91C1C", fontSize: 12, marginTop: 12, lineHeight: 18 },
});