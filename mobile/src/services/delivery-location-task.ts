import axios from "axios";
import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import * as TaskManager from "expo-task-manager";
import { apiClient } from "@/services/api";

export const DELIVERY_LOCATION_TASK = "ts-kitchen-active-delivery-location";
const ACCESS_TOKEN_KEY = "ts-kitchen.access-token";
const ACTIVE_ASSIGNMENT_KEY = "ts-kitchen.active-delivery-assignments";

async function removeAssignment(assignmentId: string): Promise<void> {
  const raw = await SecureStore.getItemAsync(ACTIVE_ASSIGNMENT_KEY);
  let ids: string[] = [];
  if (raw) {
    try { ids = JSON.parse(raw) as string[]; }
    catch { ids = [raw]; }
  }
  const remaining = ids.filter((id) => id !== assignmentId);
  if (remaining.length) {
    await SecureStore.setItemAsync(ACTIVE_ASSIGNMENT_KEY, JSON.stringify(remaining));
  } else {
    if (await Location.hasStartedLocationUpdatesAsync(DELIVERY_LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(DELIVERY_LOCATION_TASK);
    }
    await SecureStore.deleteItemAsync(ACTIVE_ASSIGNMENT_KEY);
  }
}

interface LocationTaskPayload {
  locations?: Location.LocationObject[];
}

if (!TaskManager.isTaskDefined(DELIVERY_LOCATION_TASK)) {
  TaskManager.defineTask<LocationTaskPayload>(DELIVERY_LOCATION_TASK, async ({ data, error }) => {
    if (error || !data?.locations?.length) return;
    const rawIds = await SecureStore.getItemAsync(ACTIVE_ASSIGNMENT_KEY);
    const accessToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
    if (!rawIds || !accessToken) return;

    let assignmentIds: string[];
    try { assignmentIds = JSON.parse(rawIds) as string[]; }
    catch { assignmentIds = [rawIds]; }
    const latest = data.locations[data.locations.length - 1];

    for (const assignmentId of assignmentIds) {
      try {
        await apiClient.patch(
          `/delivery/assignments/${assignmentId}/location`,
          { latitude: latest.coords.latitude, longitude: latest.coords.longitude },
          { headers: { Authorization: `Bearer ${accessToken}` } },
        );
      } catch (cause) {
        if (axios.isAxiosError(cause) && cause.response?.status === 401) {
          await SecureStore.deleteItemAsync(ACTIVE_ASSIGNMENT_KEY);
          if (await Location.hasStartedLocationUpdatesAsync(DELIVERY_LOCATION_TASK)) {
            await Location.stopLocationUpdatesAsync(DELIVERY_LOCATION_TASK);
          }
          return;
        }
        if (axios.isAxiosError(cause) && [403, 404, 409].includes(cause.response?.status || 0)) {
          await removeAssignment(assignmentId);
        }
        // Network failures are best-effort; the next scheduled sample can retry.
      }
    }
  });
}
