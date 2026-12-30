import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApi, getApiErrorMessage, postApi } from "@/services/api";
import { requestCurrentLocation, reverseGeocodeCoordinates } from "@/services/location";

interface CartResponse { cartId: number; totalItems: number; subtotal: number; }
interface FoodItem {
  id: number;
  name: string;
  description?: string;
  categoryName?: string;
  price: number;
  imageUrl?: string;
  vegetarian?: boolean;
  preparationTimeMinutes?: number;
  available?: boolean;
}

export default function MenuScreen() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [cartMessage, setCartMessage] = useState("");
  const queryClient = useQueryClient();
  const addToCart = useMutation({
    mutationFn: (foodItemId: number) => postApi<CartResponse, { foodItemId: number; quantity: number }>("/customers/cart/items", { foodItemId, quantity: 1 }),
    onSuccess: async () => {
      setCartMessage("Added to your cart.");
      await queryClient.invalidateQueries({ queryKey: ["mobile", "cart"] });
    },
    onError: (error) => setCartMessage(getApiErrorMessage(error, "Could not add this item to cart.")),
  });
  const menuQuery = useQuery({
    queryKey: ["mobile", "public-menu"],
    queryFn: () => getApi<FoodItem[]>("/menu/items/available"),
  });

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (menuQuery.data || []).filter((item) =>
      !term || item.name.toLowerCase().includes(term) || item.categoryName?.toLowerCase().includes(term),
    );
  }, [menuQuery.data, search]);

  async function useMyLocation() {
    setLocationBusy(true);
    setLocationError("");
    try {
      const result = await requestCurrentLocation();
      if (!result.granted) {
        setLocationError(result.message);
        return;
      }
      const address = await reverseGeocodeCoordinates(result.coordinates);
      setLocation(address || `${result.coordinates.latitude.toFixed(5)}, ${result.coordinates.longitude.toFixed(5)}`);
    } catch (error) {
      setLocationError(getApiErrorMessage(error, "Could not read your location."));
    } finally {
      setLocationBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable>
        <View style={styles.headerText}><Text style={styles.brand}>TS Kitchen</Text><Text style={styles.subBrand}>Fresh food, made with care</Text></View>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.locationCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationTitle}>Delivery location</Text>
            <Text style={styles.locationText}>{location || "Set your current location"}</Text>
          </View>
          <Pressable onPress={useMyLocation} disabled={locationBusy} style={styles.locationButton}>
            {locationBusy ? <ActivityIndicator color="#C2410C" /> : <Text style={styles.locationButtonText}>Use GPS</Text>}
          </Pressable>
        </View>
        {!!locationError && <Text style={styles.locationError}>{locationError}</Text>}
        <View style={styles.menuHeadingRow}>
          <Text style={styles.heading}>What are you craving?</Text>
          <Pressable onPress={() => router.push("/cart")} style={styles.cartButton}><Text style={styles.cartButtonText}>Cart</Text></Pressable>
        </View>
        {!!cartMessage && <Text style={styles.cartMessage}>{cartMessage}</Text>}
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search food or category"
          placeholderTextColor="#94A3B8"
          style={styles.search}
          returnKeyType="search"
        />
        {menuQuery.isLoading ? (
          <View style={styles.state}><ActivityIndicator size="large" color="#EA580C" /><Text style={styles.stateText}>Loading today's menu…</Text></View>
        ) : menuQuery.error ? (
          <View style={styles.empty}><Text style={styles.emptyTitle}>Menu could not be loaded</Text><Text style={styles.emptyText}>{getApiErrorMessage(menuQuery.error)}</Text><Pressable onPress={() => void menuQuery.refetch()}><Text style={styles.retry}>Try again</Text></Pressable></View>
        ) : filteredItems.length === 0 ? (
          <View style={styles.empty}><Text style={styles.emptyTitle}>No food items found</Text><Text style={styles.emptyText}>Try another search or check back soon.</Text></View>
        ) : (
          <View style={styles.list}>
            {filteredItems.map((item) => (
              <View key={item.id} style={styles.foodCard}>
                {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.foodImage} /> : <View style={[styles.foodImage, styles.imageFallback]}><Text style={styles.imageEmoji}>🍛</Text></View>}
                <View style={styles.foodInfo}>
                  <View style={styles.nameRow}>
                    <View style={[styles.vegMark, { borderColor: item.vegetarian ? "#16A34A" : "#DC2626" }]}><View style={[styles.vegDot, { backgroundColor: item.vegetarian ? "#16A34A" : "#DC2626" }]} /></View>
                    <Text style={styles.foodName} numberOfLines={2}>{item.name}</Text>
                  </View>
                  {!!item.categoryName && <Text style={styles.category}>{item.categoryName}</Text>}
                  {!!item.description && <Text style={styles.description} numberOfLines={2}>{item.description}</Text>}
                  <View style={styles.bottomRow}>
                    <Text style={styles.price}>₹{Number(item.price).toFixed(2)}</Text>
                    {!!item.preparationTimeMinutes && <Text style={styles.prep}>{item.preparationTimeMinutes} min</Text>}
                  </View>
                  <Pressable onPress={() => addToCart.mutate(item.id)} disabled={addToCart.isPending || item.available === false} style={styles.addButton}>
                    <Text style={styles.addButtonText}>{addToCart.isPending ? "Adding…" : "Add to cart"}</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8FAFC" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, paddingVertical: 12, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFF7ED", alignItems: "center", justifyContent: "center" },
  backText: { color: "#C2410C", fontSize: 30, lineHeight: 33 },
  headerText: { marginLeft: 12 },
  brand: { color: "#0F172A", fontSize: 18, fontWeight: "900" },
  subBrand: { color: "#64748B", fontSize: 11, marginTop: 2 },
  content: { padding: 18, paddingBottom: 40 },
  locationCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 16, padding: 14, marginBottom: 22 },
  locationTitle: { color: "#0F172A", fontWeight: "800", fontSize: 13 },
  locationText: { color: "#64748B", fontSize: 11, marginTop: 4 },
  locationButton: { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFF7ED", borderRadius: 11 },
  locationButtonText: { color: "#C2410C", fontSize: 12, fontWeight: "800" },
  locationError: { color: "#B91C1C", fontSize: 12, marginTop: -12, marginBottom: 15 },
  menuHeadingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heading: { color: "#0F172A", fontSize: 23, fontWeight: "900", marginBottom: 13, flex: 1 },
  cartButton: { backgroundColor: "#111827", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, marginBottom: 13 },
  cartButtonText: { color: "#FFFFFF", fontWeight: "800", fontSize: 12 },
  cartMessage: { color: "#C2410C", fontSize: 12, fontWeight: "700", marginBottom: 10 },
  search: { height: 50, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 14, paddingHorizontal: 15, backgroundColor: "#FFFFFF", color: "#0F172A", marginBottom: 18 },
  list: { gap: 12 },
  foodCard: { flexDirection: "row", backgroundColor: "#FFFFFF", borderRadius: 17, padding: 11, borderWidth: 1, borderColor: "#E2E8F0", gap: 12 },
  foodImage: { width: 112, height: 112, borderRadius: 13, backgroundColor: "#F1F5F9" },
  imageFallback: { alignItems: "center", justifyContent: "center" },
  imageEmoji: { fontSize: 38 },
  foodInfo: { flex: 1, justifyContent: "space-between", paddingVertical: 2 },
  nameRow: { flexDirection: "row", alignItems: "flex-start", gap: 7 },
  vegMark: { width: 14, height: 14, borderWidth: 1.5, borderRadius: 3, alignItems: "center", justifyContent: "center", marginTop: 2 },
  vegDot: { width: 6, height: 6, borderRadius: 4 },
  foodName: { color: "#0F172A", fontSize: 14, fontWeight: "800", flex: 1 },
  category: { color: "#EA580C", fontSize: 10, fontWeight: "700", marginTop: 4 },
  description: { color: "#64748B", fontSize: 11, lineHeight: 16, marginTop: 4 },
  bottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 7 },
  price: { color: "#0F172A", fontWeight: "900", fontSize: 15 },
  prep: { color: "#64748B", fontSize: 10 },
  addButton: { alignSelf: "flex-start", backgroundColor: "#FFF7ED", borderRadius: 9, paddingHorizontal: 11, paddingVertical: 7, marginTop: 8 },
  addButtonText: { color: "#C2410C", fontWeight: "800", fontSize: 11 },
  state: { padding: 30, alignItems: "center", gap: 10 },
  stateText: { color: "#64748B", fontSize: 12 },
  empty: { padding: 22, backgroundColor: "#FFFFFF", borderRadius: 16, alignItems: "center" },
  emptyTitle: { color: "#0F172A", fontWeight: "800", fontSize: 15 },
  emptyText: { color: "#64748B", fontSize: 12, marginTop: 6, textAlign: "center" },
  retry: { color: "#C2410C", fontWeight: "800", marginTop: 14 },
});