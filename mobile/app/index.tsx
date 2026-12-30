import { Redirect } from "expo-router";
import { useAuthStore } from "@/stores/auth-store";

export default function IndexScreen() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  if (!isHydrated) return null;
  return <Redirect href={accessToken ? "/(app)" : "/browse"} />;
}
