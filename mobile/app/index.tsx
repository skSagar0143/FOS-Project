import { Redirect } from "expo-router";
import { useAuthStore } from "@/stores/auth-store";

export default function IndexRoute() {
  const accessToken = useAuthStore((state) => state.accessToken);
  return <Redirect href={accessToken ? "/(app)" : "/login"} />;
}