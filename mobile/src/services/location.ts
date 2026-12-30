import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import * as TaskManager from "expo-task-manager";
import { DELIVERY_LOCATION_TASK } from "@/services/delivery-location-task";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type LocationPermissionResult =
  | { granted: true; coordinates: Coordinates }
  | { granted: false; reason: "denied" | "unavailable"; message: string };

export async function requestCurrentLocation(): Promise<LocationPermissionResult> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    return {
      granted: false,
      reason: "denied",
      message: "Location permission was not granted. You can enter the address manually.",
    };
  }

  try {
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      granted: true,
      coordinates: {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      },
    };
  } catch {
    return {
      granted: false,
      reason: "unavailable",
      message: "Your current location is unavailable. Please try again or enter the address manually.",
    };
  }
}

export async function reverseGeocodeCoordinates(coordinates: Coordinates): Promise<string> {
  const results = await Location.reverseGeocodeAsync(coordinates);
  const place = results[0];
  if (!place) return "";
  return [
    place.name,
    place.street,
    place.district,
    place.city,
    place.region,
    place.postalCode,
  ].filter(Boolean).join(", ");
}
const ACTIVE_ASSIGNMENT_KEY = "ts-kitchen.active-delivery-assignments";

export async function startBackgroundDeliveryLocationUpdates(assignmentId: number): Promise<boolean> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted) return false;

  try {
    if (!(await TaskManager.isAvailableAsync())) return false;
    const background = await Location.requestBackgroundPermissionsAsync();
    if (!background.granted) return false;

    const rawIds = await SecureStore.getItemAsync(ACTIVE_ASSIGNMENT_KEY);
    let ids: string[] = [];
    if (rawIds) {
      try { ids = JSON.parse(rawIds) as string[]; }
      catch { ids = [rawIds]; }
    }
    const nextIds = [...new Set([...ids, String(assignmentId)])];
    await SecureStore.setItemAsync(ACTIVE_ASSIGNMENT_KEY, JSON.stringify(nextIds));
    const alreadyStarted = await Location.hasStartedLocationUpdatesAsync(DELIVERY_LOCATION_TASK);
    if (!alreadyStarted) {
      await Location.startLocationUpdatesAsync(DELIVERY_LOCATION_TASK, {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 12_000,
        distanceInterval: 25,
        pausesUpdatesAutomatically: true,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: "TS Kitchen delivery in progress",
          notificationBody: "Your location is shared with the customer while this delivery is active.",
          notificationColor: "#EA580C",
        },
      });
    }
    return true;
  } catch {
    try {
      await stopBackgroundDeliveryLocationUpdates(assignmentId);
    } catch {
      // Permission or native task errors must not block the delivery workflow.
    }
    return false;
  }
}

export async function stopBackgroundDeliveryLocationUpdates(assignmentId?: number): Promise<void> {
  const rawIds = await SecureStore.getItemAsync(ACTIVE_ASSIGNMENT_KEY);
  let ids: string[] = [];
  if (rawIds) {
    try { ids = JSON.parse(rawIds) as string[]; }
    catch { ids = [rawIds]; }
  }
  const remaining = assignmentId == null ? [] : ids.filter((id) => id !== String(assignmentId));
  if (remaining.length) {
    await SecureStore.setItemAsync(ACTIVE_ASSIGNMENT_KEY, JSON.stringify(remaining));
    return;
  }
  try {
    const started = await Location.hasStartedLocationUpdatesAsync(DELIVERY_LOCATION_TASK);
    if (started) await Location.stopLocationUpdatesAsync(DELIVERY_LOCATION_TASK);
  } finally {
    await SecureStore.deleteItemAsync(ACTIVE_ASSIGNMENT_KEY);
  }
}
