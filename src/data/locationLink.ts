import * as Location from 'expo-location';

const LOCATION_TIMEOUT_MS = 8000;

/** A Google Maps link for the current position, or null if permission is denied or it takes too long. */
export async function getLocationLink(): Promise<string | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return null;
    const fresh = Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), LOCATION_TIMEOUT_MS)),
    ]);
    const pos = (await fresh) ?? (await Location.getLastKnownPositionAsync());
    if (!pos) return null;
    return `https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`;
  } catch {
    return null;
  }
}