import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, patchApi, postApi } from "@/services/api";
import { startBackgroundDeliveryLocationUpdates, stopBackgroundDeliveryLocationUpdates } from "@/services/location";

interface Assignment {
  id: number; orderId: number; orderNumber: string; customerName: string; customerPhone: string;
  deliveryAddress: string; orderStatus: string; paymentMethod: string; paymentStatus: string;
  totalAmount: number; assignmentStatus: string; deliveryNote?: string;
}
interface Coordinates { latitude: number; longitude: number; }

export default function DeliveryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const assignmentId = Number(id);
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [locationState, setLocationState] = useState("Location sharing is off until pickup.");
  const [actionError, setActionError] = useState("");
  const assignmentQuery = useQuery({
    queryKey: ["mobile", "delivery-assignment", assignmentId],
    queryFn: () => getApi<Assignment>(`/delivery/assignments/${assignmentId}`),
    enabled: Number.isFinite(assignmentId),
    refetchInterval: 15_000,
  });
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["mobile", "delivery-assignment", assignmentId] }),
      queryClient.invalidateQueries({ queryKey: ["mobile", "delivery-all"] }),
      queryClient.invalidateQueries({ queryKey: ["mobile", "delivery-active"] }),
    ]);
  };
  const action = useMutation({
    mutationFn: async (kind: "accept" | "reject" | "pickup" | "collect-cash" | "complete") => {
      if (kind === "accept") return postApi<Assignment>(`/delivery/assignments/${assignmentId}/accept`);
      if (kind === "reject") return postApi<Assignment, { reason: string }>(`/delivery/assignments/${assignmentId}/reject`, { reason: "Declined from TS Kitchen mobile app" });
      if (kind === "pickup") return postApi<Assignment>(`/delivery/assignments/${assignmentId}/pickup`);
      if (kind === "collect-cash") return postApi<unknown>(`/delivery/assignments/${assignmentId}/collect-cash`);
      return postApi<Assignment, { deliveryNote: string }>(`/delivery/assignments/${assignmentId}/complete`, { deliveryNote: note.trim() });
    },
    onSuccess: async (_result, kind) => {
      setActionError("");
      if (kind === "complete") await stopBackgroundDeliveryLocationUpdates(assignmentId);
      await refresh();
    },
    onError: (error) => setActionError(getApiErrorMessage(error)),
  });

  const assignment = assignmentQuery.data;

  useEffect(() => {
    if (!assignment || assignment.assignmentStatus !== "PICKED_UP" || assignment.orderStatus !== "OUT_FOR_DELIVERY") return;
    let mounted = true;
    let subscription: Location.LocationSubscription | null = null;

    const startForegroundSharing = async () => {
      const permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted) {
        if (mounted) setLocationState("Location permission denied. Enable it in device settings to share delivery progress.");
        return;
      }
      try {
        subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, timeInterval: 10_000, distanceInterval: 25 },
          async (position) => {
            const coordinates: Coordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude };
            try {
              await patchApi<void, Coordinates>(`/delivery/assignments/${assignment.id}/location`, coordinates);
              if (mounted) setLocationState("Sharing your latest location while this delivery screen is open.");
            } catch {
              if (mounted) setLocationState("Could not update location. Check your network connection.");
            }
          },
        );
        if (mounted) setLocationState("Foreground location sharing is active. It pauses when you close this screen.");
      } catch {
        if (mounted) setLocationState("Unable to start location updates on this device.");
      }
    };

    (async () => {
      const foreground = await Location.requestForegroundPermissionsAsync();
      if (!mounted) return;
      if (!foreground.granted) {
        setLocationState("Location permission denied. You can still use the map directions.");
        return;
      }

      const background = await Location.getBackgroundPermissionsAsync();
      if (background.granted) {
        const started = await startBackgroundDeliveryLocationUpdates(assignment.id);
        if (mounted && started) setLocationState("Background GPS sharing is active for this delivery. It stops when the delivery is completed.");
        else if (mounted) await startForegroundSharing();
        return;
      }

      Alert.alert(
        "Share location during delivery?",
        "TS Kitchen can share your GPS location with the customer while this delivery is active, even when the app is minimized. Sharing stops when you complete the delivery. You can choose foreground-only sharing instead.",
        [
          { text: "Foreground only", style: "cancel", onPress: () => { void startForegroundSharing(); } },
          { text: "Allow background", onPress: () => {
            void (async () => {
              const started = await startBackgroundDeliveryLocationUpdates(assignment.id);
              if (mounted && started) setLocationState("Background GPS sharing is active for this delivery. It stops when the delivery is completed.");
              else if (mounted) await startForegroundSharing();
            })();
          } },
        ],
        { cancelable: false },
      );
    })();

    return () => { mounted = false; subscription?.remove(); };
  }, [assignment?.id, assignment?.assignmentStatus, assignment?.orderStatus]);

  useEffect(() => {
    if (assignment?.assignmentStatus === "DELIVERED" || assignment?.orderStatus === "DELIVERED") {
      void stopBackgroundDeliveryLocationUpdates(assignment.id);
    }
  }, [assignment?.assignmentStatus, assignment?.orderStatus]);

  function openNavigation() {
    if (!assignment) return;
    const destination = encodeURIComponent(assignment.deliveryAddress);
    void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${destination}`);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Delivery details</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {assignmentQuery.isLoading ? <ActivityIndicator color="#EA580C" size="large" /> : null}
        {assignmentQuery.error ? <View style={styles.card}><Text style={styles.error}>{getApiErrorMessage(assignmentQuery.error)}</Text></View> : null}
        {assignment ? (
          <>
            <View style={styles.hero}><Text style={styles.eyebrow}>{assignment.orderNumber}</Text><Text style={styles.heroTitle}>{assignment.assignmentStatus.replaceAll("_", " ")}</Text><Text style={styles.heroSub}>{assignment.orderStatus.replaceAll("_", " ")}</Text></View>
            <View style={styles.card}>
              <Text style={styles.section}>Customer</Text>
              <Text style={styles.body}>{assignment.customerName}</Text>
              <Text style={styles.body}>{assignment.customerPhone}</Text>
              <Pressable onPress={() => Linking.openURL(`tel:${assignment.customerPhone}`)} style={styles.secondary}><Text style={styles.secondaryText}>Call customer</Text></Pressable>
            </View>
            <View style={styles.card}>
              <Text style={styles.section}>Delivery address</Text><Text style={styles.body}>{assignment.deliveryAddress}</Text>
              <Pressable onPress={openNavigation} style={styles.primary}><Text style={styles.primaryText}>Open directions in Maps</Text></Pressable>
            </View>
            <View style={styles.card}>
              <Text style={styles.section}>Payment</Text>
              <Text style={styles.body}>{assignment.paymentMethod} · {assignment.paymentStatus}</Text>
              <Text style={styles.amount}>₹{Number(assignment.totalAmount).toFixed(2)}</Text>
            </View>
            <View style={styles.locationCard}><Text style={styles.section}>GPS delivery tracking</Text><Text style={styles.locationText}>{locationState}</Text><Text style={styles.locationHint}>Location is shared only while this delivery is picked up. Foreground-only sharing pauses when this screen closes; background sharing can continue while the app is minimized and stops when the delivery is completed.</Text></View>
            {assignment.assignmentStatus === "ASSIGNED" ? <View style={styles.actionRow}><Pressable disabled={action.isPending} onPress={() => action.mutate("accept")} style={styles.primaryHalf}><Text style={styles.primaryText}>Accept</Text></Pressable><Pressable disabled={action.isPending} onPress={() => action.mutate("reject")} style={styles.rejectHalf}><Text style={styles.rejectText}>Decline</Text></Pressable></View> : null}
            {assignment.assignmentStatus === "ACCEPTED" ? <Pressable disabled={action.isPending} onPress={() => action.mutate("pickup")} style={styles.primary}><Text style={styles.primaryText}>Confirm pickup</Text></Pressable> : null}
            {assignment.assignmentStatus === "PICKED_UP" && assignment.paymentMethod === "COD" && assignment.paymentStatus !== "PAID" ? <Pressable disabled={action.isPending} onPress={() => action.mutate("collect-cash")} style={styles.primary}><Text style={styles.primaryText}>Collect cash payment</Text></Pressable> : null}
            {assignment.assignmentStatus === "PICKED_UP" && assignment.paymentStatus === "PAID" ? (
              <View style={styles.card}><Text style={styles.section}>Complete delivery</Text><TextInput value={note} onChangeText={setNote} placeholder="Delivery note (optional)" placeholderTextColor="#94A3B8" style={styles.input} /><Pressable disabled={action.isPending} onPress={() => action.mutate("complete")} style={styles.primary}><Text style={styles.primaryText}>Mark as delivered</Text></Pressable></View>
            ) : null}
            {assignment.assignmentStatus === "DELIVERED" ? <View style={styles.success}><Text style={styles.successText}>Delivery completed successfully.</Text></View> : null}
            {action.isPending ? <ActivityIndicator color="#EA580C" /> : null}
            {!!actionError && <Text style={styles.error}>{actionError}</Text>}
          </>
        ) : null}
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
  content: { padding: 18, paddingBottom: 44, gap: 12 },
  hero: { backgroundColor: "#111827", padding: 20, borderRadius: 18 },
  eyebrow: { color: "#FDBA74", fontWeight: "900", fontSize: 10, letterSpacing: 1.4 },
  heroTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 24, marginTop: 8 },
  heroSub: { color: "#CBD5E1", fontSize: 12, marginTop: 6 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 15, fontWeight: "900", marginBottom: 7 },
  body: { color: "#334155", fontSize: 12, lineHeight: 19, marginTop: 4 },
  amount: { color: "#0F172A", fontWeight: "900", fontSize: 18, marginTop: 8 },
  primary: { backgroundColor: "#EA580C", borderRadius: 12, minHeight: 48, alignItems: "center", justifyContent: "center", padding: 13, marginTop: 12 },
  primaryText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  secondary: { backgroundColor: "#FFF7ED", borderRadius: 11, padding: 12, alignItems: "center", marginTop: 12 },
  secondaryText: { color: "#C2410C", fontWeight: "900", fontSize: 12 },
  locationCard: { backgroundColor: "#EFF6FF", borderRadius: 16, padding: 16 },
  locationText: { color: "#1E40AF", fontSize: 12, fontWeight: "700" },
  locationHint: { color: "#475569", fontSize: 10, lineHeight: 15, marginTop: 7 },
  actionRow: { flexDirection: "row", gap: 10 },
  primaryHalf: { flex: 1, backgroundColor: "#EA580C", borderRadius: 12, minHeight: 48, alignItems: "center", justifyContent: "center" },
  rejectHalf: { flex: 1, backgroundColor: "#FEF2F2", borderRadius: 12, minHeight: 48, alignItems: "center", justifyContent: "center" },
  rejectText: { color: "#B91C1C", fontWeight: "900", fontSize: 12 },
  input: { height: 46, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 12, color: "#0F172A", backgroundColor: "#F8FAFC" },
  success: { backgroundColor: "#DCFCE7", borderRadius: 14, padding: 16 },
  successText: { color: "#166534", fontWeight: "900", fontSize: 13 },
  error: { color: "#B91C1C", fontSize: 12, lineHeight: 18 },
});