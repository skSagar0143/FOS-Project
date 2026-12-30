import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import * as TaskManager from "expo-task-manager";
import { apiClient } from "@/services/api";

export const DELIVERY_LOCATION_TASK = "ts-kitchen-active-delivery-location";
const ACCESS_TOKEN_KEY = "ts-kitchen.access-token";
const ACTIVE_ASSIGNMENT_KEY = "ts-kitchen.active-delivery-assignment";

interface LocationTaskPayload {
  locations?: Location.LocationObject[];
}

if (!TaskManager.isTaskDefined(DELIVERY_LOCATION_TASK)) {
  TaskManager.defineTask<LocationTaskPayload>(DELIVERY_LOCATION_TASK, async ({ data, error }) => {
    if (error || !data?.locations?.length) return;
    const assignmentId = await SecureStore.getItemAsync(ACTIVE_ASSIGNMENT_KEY);
    const accessToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
    if (!assignmentId || !accessToken) return;

    const latest = data.locations[data.locations.length - 1];
    try {
      await apiClient.patch(
        `/delivery/assignments/${assignmentId}/location`,
        { latitude: latest.coords.latitude, longitude: latest.coords.longitude },
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
    } catch {
      // Location samples are best-effort; the next scheduled sample can retry.
    }
  });
}
