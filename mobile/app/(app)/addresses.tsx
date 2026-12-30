import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { deleteApi, getApi, getApiErrorMessage, patchApi, postApi, putApi } from "@/services/api";
import { requestCurrentLocation, reverseGeocodeCoordinates } from "@/services/location";
interface Address { id: number; addressType: "HOME" | "WORK" | "OTHER"; fullName: string; phone: string; addressLine1: string; addressLine2?: string; landmark?: string; city: string; state: string; pincode: string; defaultAddress: boolean; latitude?: number; longitude?: number; }
type Payload = Omit<Address, "id" | "defaultAddress"> & { defaultAddress: boolean };
const empty: Payload = { addressType: "HOME", fullName: "", phone: "", addressLine1: "", addressLine2: "", landmark: "", city: "", state: "", pincode: "", defaultAddress: false };
export default function AddressesScreen() {
  const client = useQueryClient();
  const [form, setForm] = useState<Payload>(empty);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [gpsBusy, setGpsBusy] = useState(false);
  const query = useQuery({ queryKey: ["mobile", "addresses"], queryFn: () => getApi<Address[]>("/customers/addresses") });
  const save = useMutation({
    mutationFn: () => editingId ? putApi<Address, Payload>(`/customers/addresses/${editingId}`, form) : postApi<Address, Payload>("/customers/addresses", form),
    onSuccess: async () => { setMessage("Address saved."); setShowForm(false); setEditingId(null); setForm(empty); await client.invalidateQueries({ queryKey: ["mobile", "addresses"] }); },
    onError: (error) => setMessage(getApiErrorMessage(error)),
  });
  const remove = useMutation({ mutationFn: (id: number) => deleteApi<void>(`/customers/addresses/${id}`), onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "addresses"] }), onError: (error) => setMessage(getApiErrorMessage(error)) });
  const makeDefault = useMutation({ mutationFn: (id: number) => patchApi<Address>(`/customers/addresses/${id}/default`), onSuccess: async () => client.invalidateQueries({ queryKey: ["mobile", "addresses"] }), onError: (error) => setMessage(getApiErrorMessage(error)) });
  function update<K extends keyof Payload>(key: K, value: Payload[K]) { setForm((current) => ({ ...current, [key]: value })); }
  async function useGps() {
    setGpsBusy(true);
    try {
      const result = await requestCurrentLocation();
      if (!result.granted) { setMessage(result.message); return; }
      const address = await reverseGeocodeCoordinates(result.coordinates);
      setForm((current) => ({ ...current, addressLine1: address || current.addressLine1, latitude: result.coordinates.latitude, longitude: result.coordinates.longitude }));
      setMessage("GPS coordinates added. Review the address before saving.");
    } catch (error) { setMessage(getApiErrorMessage(error)); }
    finally { setGpsBusy(false); }
  }
  function submit() {
    if (!form.fullName.trim() || !/^[6-9][0-9]{9}$/.test(form.phone) || !form.addressLine1.trim() || !form.city.trim() || !form.state.trim() || !/^[0-9]{6}$/.test(form.pincode)) {
      setMessage("Complete name, valid mobile, address, city, state and PIN code."); return;
    }
    save.mutate();
  }
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>Delivery addresses</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => { setForm(empty); setEditingId(null); setShowForm((v) => !v); }} style={styles.primary}><Text style={styles.primaryText}>{showForm ? "Close form" : "+ Add address"}</Text></Pressable>
        {showForm ? <View style={styles.form}>
          <Text style={styles.section}>{editingId ? "Edit address" : "New address"}</Text>
          <Pressable onPress={useGps} disabled={gpsBusy} style={styles.gps}>{gpsBusy ? <ActivityIndicator color="#C2410C" /> : <Text style={styles.gpsText}>Use current GPS location</Text>}</Pressable>
          <View style={styles.typeRow}>{(["HOME", "WORK", "OTHER"] as const).map((type) => <Pressable key={type} onPress={() => update("addressType", type)} style={[styles.type, form.addressType === type && styles.typeActive]}><Text style={[styles.typeText, form.addressType === type && styles.typeTextActive]}>{type}</Text></Pressable>)}</View>
          <Field label="Full name" value={form.fullName} onChangeText={(v) => update("fullName", v)} />
          <Field label="10-digit mobile" value={form.phone} onChangeText={(v) => update("phone", v.replace(/\D/g, "").slice(0, 10))} />
          <Field label="Address line 1" value={form.addressLine1} onChangeText={(v) => update("addressLine1", v)} />
          <Field label="Address line 2" value={form.addressLine2 || ""} onChangeText={(v) => update("addressLine2", v)} />
          <Field label="Landmark" value={form.landmark || ""} onChangeText={(v) => update("landmark", v)} />
          <Field label="City" value={form.city} onChangeText={(v) => update("city", v)} />
          <Field label="State" value={form.state} onChangeText={(v) => update("state", v)} />
          <Field label="6-digit PIN code" value={form.pincode} onChangeText={(v) => update("pincode", v.replace(/\D/g, "").slice(0, 6))} />
          <Pressable onPress={submit} disabled={save.isPending} style={styles.primary}>{save.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Save address</Text>}</Pressable>
        </View> : null}
        {query.isLoading ? <ActivityIndicator color="#EA580C" /> : null}
        {query.error ? <Text style={styles.error}>{getApiErrorMessage(query.error)}</Text> : null}
        {query.data?.map((address) => <View key={address.id} style={styles.card}>
          <View style={styles.row}><Text style={styles.name}>{address.addressType}</Text>{address.defaultAddress ? <Text style={styles.default}>DEFAULT</Text> : null}</View>
          <Text style={styles.meta}>{address.fullName} · {address.phone}</Text>
          <Text style={styles.meta}>{[address.addressLine1, address.addressLine2, address.landmark, address.city, address.state, address.pincode].filter(Boolean).join(", ")}</Text>
          <View style={styles.actions}>
            <Pressable onPress={() => { setForm({ ...address }); setEditingId(address.id); setShowForm(true); }}><Text style={styles.action}>Edit</Text></Pressable>
            {!address.defaultAddress ? <Pressable onPress={() => makeDefault.mutate(address.id)}><Text style={styles.action}>Make default</Text></Pressable> : null}
            <Pressable onPress={() => remove.mutate(address.id)}><Text style={styles.delete}>Delete</Text></Pressable>
          </View>
        </View>)}
        {!!message && <Text style={styles.message}>{message}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
function Field({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  return <View style={{ marginTop: 8 }}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={label} placeholderTextColor="#94A3B8" style={styles.input} /></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  title: { color: "#0F172A", fontSize: 19, fontWeight: "900" },
  content: { padding: 18, paddingBottom: 42, gap: 11 },
  primary: { backgroundColor: "#EA580C", height: 46, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  form: { backgroundColor: "#FFFFFF", borderRadius: 15, padding: 15, borderWidth: 1, borderColor: "#E2E8F0" },
  section: { color: "#0F172A", fontSize: 16, fontWeight: "900" },
  gps: { backgroundColor: "#FFF7ED", borderRadius: 10, height: 40, alignItems: "center", justifyContent: "center", marginTop: 10 },
  gpsText: { color: "#C2410C", fontWeight: "800", fontSize: 11 },
  typeRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  type: { backgroundColor: "#F1F5F9", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9 },
  typeActive: { backgroundColor: "#EA580C" },
  typeText: { color: "#475569", fontWeight: "800", fontSize: 10 },
  typeTextActive: { color: "#FFFFFF" },
  label: { color: "#334155", fontSize: 10, fontWeight: "800", marginBottom: 5 },
  input: { height: 42, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 9, paddingHorizontal: 10, color: "#0F172A", backgroundColor: "#F8FAFC" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  name: { color: "#0F172A", fontWeight: "900", fontSize: 13 },
  default: { color: "#15803D", fontWeight: "900", fontSize: 9 },
  meta: { color: "#64748B", fontSize: 10, lineHeight: 16, marginTop: 6 },
  actions: { flexDirection: "row", gap: 17, marginTop: 12 },
  action: { color: "#C2410C", fontSize: 10, fontWeight: "900" },
  delete: { color: "#B91C1C", fontSize: 10, fontWeight: "900" },
  message: { color: "#C2410C", fontSize: 11 },
  error: { color: "#B91C1C", fontSize: 12 },
});