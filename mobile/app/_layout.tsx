import { router, Stack } from "expo-router";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";
import { restoreSession } from "@/services/api";
import "@/services/delivery-location-task";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 20_000, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});

function AppNavigator() {
  const hydrate = useAuthStore((state) => state.hydrate);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  useEffect(() => {
    let active = true;
    void (async () => {
      await hydrate();
      if (active) await restoreSession();
    })();
    return () => { active = false; };
  }, [hydrate]);

  useEffect(() => {
    const openNotification = (notification: Notifications.Notification) => {
      const data = notification.request.content.data as Record<string, unknown> | undefined;
      const url = data?.url;
      const orderId = data?.orderId;
      const assignmentId = data?.assignmentId;
      if (typeof url === "string" && url.startsWith("/")) {
        router.push(url as never);
      } else if (typeof assignmentId === "string" || typeof assignmentId === "number") {
        router.push({ pathname: "/delivery/[id]", params: { id: String(assignmentId) } });
      } else if (typeof orderId === "string" || typeof orderId === "number") {
        router.push({ pathname: "/order/[id]", params: { id: String(orderId) } });
      }
      Notifications.clearLastNotificationResponse();
    };

    const last = Notifications.getLastNotificationResponse();
    if (last?.notification) openNotification(last.notification);
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      openNotification(response.notification);
    });
    return () => subscription.remove();
  }, []);

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#111827" }}>
        <ActivityIndicator size="large" color="#F97316" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F8FAFC" } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(app)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AppNavigator />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}