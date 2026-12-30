import * as Location from "expo-location";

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