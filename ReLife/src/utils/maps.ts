import { Linking } from 'react-native';

export function getGoogleMapsUrl(location: string): string {
  const trimmed = location.trim();
  if (!trimmed) {
    return 'https://www.google.com/maps';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

export async function openInGoogleMaps(location: string): Promise<void> {
  const url = getGoogleMapsUrl(location);
  try {
    await Linking.openURL(url);
  } catch {
    // Ignore if device cannot open external browser/maps
  }
}
