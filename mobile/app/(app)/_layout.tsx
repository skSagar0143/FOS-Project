import { Redirect, Stack, useSegments } from "expo-router";
import { useAuthStore } from "@/stores/auth-store";

export default function AuthenticatedLayout() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const segments = useSegments() as string[];
  if (!isHydrated) return null;
  if (!accessToken) return <Redirect href="/login" />;

  const section = segments[1];
  if (user && section === "admin" && user.role !== "SUPER_ADMIN") return <Redirect href="/(app)" />;
  if (user && section === "kitchen" && !(["KITCHEN_OWNER", "KITCHEN_MANAGER", "KITCHEN_STAFF"] as string[]).includes(user.role)) return <Redirect href="/(app)" />;
  if (user && (section === "delivery" || section === "deliveries") && user.role !== "DELIVERY_PERSON") return <Redirect href="/(app)" />;

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F8FAFC" } }} />;
}
