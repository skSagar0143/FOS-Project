import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { apiClient, getApi, getApiErrorMessage, patchApi, postApi, putApi } from "@/services/api";
import { requestCurrentLocation } from "@/services/location";
import { useAuthStore } from "@/stores/auth-store";
interface Kitchen {
  id: number; kitchenName: string; ownerName: string; email: string; phone: string; alternatePhone?: string;
  addressLine1: string; addressLine2?: string; landmark?: string; city: string; state: string; postalCode: string; country: string;
  latitude?: number; longitude?: number; logoUrl?: string; description?: string; fssaiLicenseNumber?: string; fssaiLicenseDocumentUrl?: string;
  deliveryEnabled?: boolean; maxDeliveryDistanceKm: number; deliveryFeePerKm: number; minimumOrderAmount: number;
  freeDeliveryEnabled?: boolean; freeDeliveryMinOrderAmount?: number; isOpen?: boolean;
}
interface OperationalStatus { acceptingOrders: boolean; manuallyOpen: boolean; statusMessage: string; nextOpeningTime?: string; }
interface FileUploadResponse { fileName: string; fileUrl: string; message: string; }
type KitchenPayload = Omit<Kitchen, "id" | "fssaiLicenseDocumentUrl" | "isOpen"> & { ownerUserId: number; };
export default function KitchenProfileScreen() {
  const client = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState<Partial<Kitchen>>({});
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState<"logo" | "fssai" | null>(null);
  const [saving, setSaving] = useState(false);
  const kitchens = useQuery({ queryKey: ["mobile", "accessible-kitchens"], queryFn: () => getApi<Kitchen[]>("/kitchen/accessible") });
  const kitchen = kitchens.data?.[0];
  const status = useQuery({ queryKey: ["mobile", "kitchen-operational-status", kitchen?.id], queryFn: () => getApi<OperationalStatus>(`/kitchen/${kitchen?.id}/operations/status`), enabled: Boolean(kitchen?.id), refetchInterval: 30_000 });
  useEffect(() => { if (kitchen) setForm(kitchen); }, [kitchen]);
  const updateAvailability = useMutation({
    mutationFn: (isOpen: boolean) => patchApi<OperationalStatus, { isOpen: boolean }>(`/kitchen/${kitchen?.id}/operations/availability`, { isOpen }),
    onSuccess: async (data) => { setMessage(data.statusMessage); await Promise.all([status.refetch(), client.invalidateQueries({ queryKey: ["mobile", "accessible-kitchens"] })]); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  async function uploadFile(kind: "logo" | "fssai") {
    if (!kitchen?.id) { setMessage("Create the kitchen profile first, then upload files."); return; }
    setUploading(kind); setMessage("");
    try {
      let uri = ""; let name = ""; let type = "";
      if (kind === "logo") {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) throw new Error("Allow photo library access to choose a kitchen logo.");
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.82 });
        if (result.canceled || !result.assets[0]) return;
        const asset = result.assets[0]; uri = asset.uri; name = asset.fileName || "kitchen-logo.jpg"; type = asset.mimeType || "image/jpeg";
      } else {
        const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
        if (result.canceled || !result.assets[0]) return;
        const asset = result.assets[0]; uri = asset.uri; name = asset.name; type = asset.mimeType || "application/pdf";
      }
      const data = new FormData();
      data.append("file", { uri, name, type } as unknown as Blob);
      const endpoint = kind === "logo" ? "kitchen-image" : "fssai-document";
      const response = await apiClient.post<FileUploadResponse>(`/files/${endpoint}?kitchenId=${kitchen.id}`, data, { headers: { "Content-Type": "multipart/form-data" } });
      setMessage(kind === "logo" ? "Kitchen logo uploaded." : "FSSAI certificate uploaded.");
      await client.invalidateQueries({ queryKey: ["mobile", "accessible-kitchens"] });
      if (kind === "logo") setForm((current) => ({ ...current, logoUrl: response.data.fileUrl }));
    } catch (error) { setMessage(getApiErrorMessage(error)); }
    finally { setUploading(null); }
  }
  async function useGps() {
    try {
      const result = await requestCurrentLocation();
      if (!result.granted) { setMessage(result.message); return; }
      setForm((current) => ({ ...current, latitude: result.coordinates.latitude, longitude: result.coordinates.longitude }));
      setMessage("Kitchen GPS coordinates updated. Save the profile to apply them.");
    } catch (error) { setMessage(getApiErrorMessage(error)); }
  }
  async function saveProfile() {
    if (!user?.id) return;
    if (!form.kitchenName?.trim() || !form.ownerName?.trim() || !form.email?.trim() || !form.phone?.trim() || !form.addressLine1?.trim() || !form.city?.trim() || !form.state?.trim() || !form.postalCode?.trim()) {
      setMessage("Complete all required kitchen and address fields."); return;
    }
    setSaving(true); setMessage("");
    const payload: KitchenPayload = {
      kitchenName: form.kitchenName, ownerName: form.ownerName, ownerUserId: user.id, email: form.email, phone: form.phone,
      alternatePhone: form.alternatePhone || "", addressLine1: form.addressLine1, addressLine2: form.addressLine2 || "",
      landmark: form.landmark || "", city: form.city, state: form.state, postalCode: form.postalCode, country: form.country || "India",
      latitude: form.latitude, longitude: form.longitude, logoUrl: form.logoUrl || "", description: form.description || "",
      fssaiLicenseNumber: form.fssaiLicenseNumber || "", deliveryEnabled: Boolean(form.deliveryEnabled),
      maxDeliveryDistanceKm: Number(form.maxDeliveryDistanceKm || 0), deliveryFeePerKm: Number(form.deliveryFeePerKm || 0),
      minimumOrderAmount: Number(form.minimumOrderAmount || 0), freeDeliveryEnabled: Boolean(form.freeDeliveryEnabled),
      freeDeliveryMinOrderAmount: Number(form.freeDeliveryMinOrderAmount || 0),
    };
    try {
      if (kitchen?.id) {
        await putApi<Kitchen, KitchenPayload>(`/kitchen/${kitchen.id}`, payload);
        setMessage("Kitchen profile saved.");
      } else {
        await postApi<Kitchen, KitchenPayload>("/kitchen", payload);
        setMessage("Kitchen profile created. You can now upload its logo and FSSAI certificate.");
      }
      await client.invalidateQueries({ queryKey: ["mobile", "accessible-kitchens"] });
    } catch (error) { setMessage(getApiErrorMessage(error)); }
    finally { setSaving(false); }
  }
  function field<K extends keyof Kitchen>(key: K, value: Kitchen[K]) { setForm((current) => ({ ...current, [key]: value })); }
  if (kitchens.isLoading) return <SafeAreaView style={styles.safe}><ActivityIndicator color="#EA580C" /></SafeAreaView>;
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>{kitchen ? "Kitchen profile" : "Create kitchen"}</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {kitchen ? <View style={styles.availability}>
          <View style={{ flex: 1 }}><Text style={styles.availabilityTitle}>Accepting orders</Text><Text style={styles.availabilitySub}>{status.data?.statusMessage || "Checking kitchen status…"}</Text></View>
          <Switch value={Boolean(status.data?.manuallyOpen)} onValueChange={(value) => updateAvailability.mutate(value)} disabled={updateAvailability.isPending} trackColor={{ true: "#16A34A" }} />
        </View> : null}
        <View style={styles.card}>
          <Text style={styles.section}>Branding & compliance</Text>
          {form.logoUrl ? <Image source={{ uri: form.logoUrl }} style={styles.logo} /> : <View style={styles.logoFallback}><Text style={styles.muted}>No kitchen logo</Text></View>}
          <Pressable onPress={() => uploadFile("logo")} disabled={uploading !== null || !kitchen} style={styles.secondary}>{uploading === "logo" ? <ActivityIndicator color="#C2410C" /> : <Text style={styles.secondaryText}>Upload kitchen logo</Text>}</Pressable>
          <Field label="FSSAI license number" value={form.fssaiLicenseNumber || ""} onChangeText={(v) => field("fssaiLicenseNumber", v)} />
          <Pressable onPress={() => uploadFile("fssai")} disabled={uploading !== null || !kitchen} style={styles.secondary}>{uploading === "fssai" ? <ActivityIndicator color="#C2410C" /> : <Text style={styles.secondaryText}>{kitchen?.fssaiLicenseDocumentUrl ? "Replace FSSAI PDF" : "Upload FSSAI PDF"}</Text>}</Pressable>
          {kitchen?.fssaiLicenseDocumentUrl ? <Text style={styles.muted}>FSSAI document uploaded.</Text> : <Text style={styles.muted}>{kitchen ? "No FSSAI document uploaded." : "Create the kitchen first to upload its certificate."}</Text>}
        </View>
        <View style={styles.card}>
          <Text style={styles.section}>Kitchen details</Text>
          <Field label="Kitchen name" value={form.kitchenName || ""} onChangeText={(v) => field("kitchenName", v)} />
          <Field label="Owner name" value={form.ownerName || ""} onChangeText={(v) => field("ownerName", v)} />
          <Field label="Email" value={form.email || ""} onChangeText={(v) => field("email", v)} />
          <Field label="Phone" value={form.phone || ""} onChangeText={(v) => field("phone", v)} />
          <Field label="Alternate phone" value={form.alternatePhone || ""} onChangeText={(v) => field("alternatePhone", v)} />
          <Field label="Description" value={form.description || ""} onChangeText={(v) => field("description", v)} />
        </View>
        <View style={styles.card}>
          <Text style={styles.section}>Kitchen address & location</Text>
          <Pressable onPress={useGps} style={styles.secondary}><Text style={styles.secondaryText}>Use current GPS coordinates</Text></Pressable>
          <Field label="Address line 1" value={form.addressLine1 || ""} onChangeText={(v) => field("addressLine1", v)} />
          <Field label="Address line 2" value={form.addressLine2 || ""} onChangeText={(v) => field("addressLine2", v)} />
          <Field label="Landmark" value={form.landmark || ""} onChangeText={(v) => field("landmark", v)} />
          <Field label="City" value={form.city || ""} onChangeText={(v) => field("city", v)} />
          <Field label="State" value={form.state || ""} onChangeText={(v) => field("state", v)} />
          <Field label="Postal code" value={form.postalCode || ""} onChangeText={(v) => field("postalCode", v)} />
          <Field label="Country" value={form.country || "India"} onChangeText={(v) => field("country", v)} />
          <Text style={styles.muted}>Coordinates: {form.latitude ?? "—"}, {form.longitude ?? "—"}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.section}>Delivery settings</Text>
          <Toggle label="Delivery enabled" value={Boolean(form.deliveryEnabled)} onChange={(v) => field("deliveryEnabled", v)} />
          <Field label="Maximum delivery distance (km)" value={String(form.maxDeliveryDistanceKm ?? "")} onChangeText={(v) => field("maxDeliveryDistanceKm", Number(v))} keyboardType="decimal-pad" />
          <Field label="Delivery fee per km (₹)" value={String(form.deliveryFeePerKm ?? "")} onChangeText={(v) => field("deliveryFeePerKm", Number(v))} keyboardType="decimal-pad" />
          <Field label="Minimum order amount (₹)" value={String(form.minimumOrderAmount ?? "")} onChangeText={(v) => field("minimumOrderAmount", Number(v))} keyboardType="decimal-pad" />
          <Toggle label="Free delivery enabled" value={Boolean(form.freeDeliveryEnabled)} onChange={(v) => field("freeDeliveryEnabled", v)} />
          <Field label="Free delivery minimum order (₹)" value={String(form.freeDeliveryMinOrderAmount ?? "")} onChangeText={(v) => field("freeDeliveryMinOrderAmount", Number(v))} keyboardType="decimal-pad" />
        </View>
        <Pressable disabled={saving} onPress={saveProfile} style={styles.primary}>{saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>{kitchen ? "Save kitchen profile" : "Create kitchen"}</Text>}</Pressable>
        {!!message && <Text style={styles.message}>{message}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
function Field({ label, value, onChangeText, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; keyboardType?: "default" | "decimal-pad" }) { return <View style={{ marginTop: 9 }}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} keyboardType={keyboardType || "default"} placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>; }
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) { return <View style={styles.toggle}><Text style={styles.label}>{label}</Text><Switch value={value} onValueChange={onChange} trackColor={{ true: "#16A34A" }} /></View>; }
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 19, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 45, gap: 12 },
  availability: { backgroundColor: "#111827", borderRadius: 15, padding: 16, flexDirection: "row", alignItems: "center", gap: 10 },
  availabilityTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  availabilitySub: { color: "#CBD5E1", fontSize: 10, lineHeight: 15, marginTop: 5 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 15, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 16, fontWeight: "900" },
  logo: { width: 86, height: 86, borderRadius: 16, marginTop: 12 },
  logoFallback: { width: 86, height: 86, borderRadius: 16, marginTop: 12, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  label: { color: "#334155", fontSize: 10, fontWeight: "800", marginBottom: 5 },
  input: { height: 42, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 9, paddingHorizontal: 10, color: "#0F172A", backgroundColor: "#F8FAFC", fontSize: 11 },
  secondary: { backgroundColor: "#FFF7ED", borderRadius: 10, paddingHorizontal: 12, height: 41, alignItems: "center", justifyContent: "center", alignSelf: "flex-start", marginTop: 10 },
  secondaryText: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 9 },
  muted: { color: "#64748B", fontSize: 10, marginTop: 8 },
  primary: { height: 48, backgroundColor: "#EA580C", borderRadius: 11, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  message: { color: "#C2410C", fontSize: 11 },
  error: { color: "#B91C1C", fontSize: 12, padding: 18 },
});