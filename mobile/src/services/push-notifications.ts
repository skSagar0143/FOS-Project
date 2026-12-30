import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { postApi } from "@/services/api";

interface DeviceTokenResponse { id: number; token: string; platform: string; }
const REGISTERED_DEVICE_TOKEN_ID = "ts-kitchen.registered-device-token-id";

export async function registerNativePushToken(): Promise<DeviceTokenResponse> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") {
    throw new Error("Push notifications can only be registered on an Android or iOS device.");
  }
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error("Notification permission was not granted.");

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "TS Kitchen updates",
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  const deviceToken = await Notifications.getDevicePushTokenAsync();
  const platform = Platform.OS.toUpperCase() as "ANDROID" | "IOS";
  const response = await postApi<DeviceTokenResponse, { token: string; platform: "ANDROID" | "IOS"; deviceName: string }>(
    "/devices/tokens",
    { token: String(deviceToken.data), platform, deviceName: `TS Kitchen ${Platform.OS}` },
  );
  await SecureStore.setItemAsync(REGISTERED_DEVICE_TOKEN_ID, String(response.id));
  return response;
}

export async function unregisterNativePushToken(): Promise<void> {
  const tokenId = await SecureStore.getItemAsync(REGISTERED_DEVICE_TOKEN_ID);
  if (!tokenId) return;
  try {
    const { deleteApi } = await import("@/services/api");
    await deleteApi<void>(`/devices/tokens/${tokenId}`);
  } finally {
    await SecureStore.deleteItemAsync(REGISTERED_DEVICE_TOKEN_ID);
  }
}