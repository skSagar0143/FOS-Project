import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { deleteApi, postApi } from "@/services/api";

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

  const projectId = Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) {
    throw new Error("Expo project ID is missing. Link the mobile app with EAS before enabling push notifications.");
  }
  const deviceToken = await Notifications.getExpoPushTokenAsync({ projectId });
  const platform = Platform.OS.toUpperCase() as "ANDROID" | "IOS";
  const response = await postApi<DeviceTokenResponse, { token: string; platform: "ANDROID" | "IOS"; deviceName: string }>(
    "/devices/tokens",
    { token: deviceToken.data, platform, deviceName: `TS Kitchen ${Platform.OS}` },
  );
  await SecureStore.setItemAsync(REGISTERED_DEVICE_TOKEN_ID, String(response.id));
  return response;
}

export async function unregisterNativePushToken(): Promise<void> {
  const tokenId = await SecureStore.getItemAsync(REGISTERED_DEVICE_TOKEN_ID);
  if (!tokenId) return;
  try {
    await deleteApi<void>(`/devices/tokens/${tokenId}`);
  } finally {
    await SecureStore.deleteItemAsync(REGISTERED_DEVICE_TOKEN_ID);
  }
}