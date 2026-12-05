import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Palette } from '@/constants/theme';

interface PlaceSuggestion {
  id: string;
  primary: string;
  secondary: string;
  fullLabel: string;
}

interface PhotonFeature {
  properties?: {
    osm_id?: number;
    name?: string;
    street?: string;
    housenumber?: string;
    postcode?: string;
    city?: string;
    district?: string;
    state?: string;
    country?: string;
    countrycode?: string;
  };
}

// Singapore bounding box (minLon, minLat, maxLon, maxLat) & center bias
const SG_BBOX = '103.6,1.15,104.05,1.48';
const SG_LAT = '1.3521';
const SG_LON = '103.8198';

async function searchPlaces(query: string, signal: AbortSignal): Promise<PlaceSuggestion[]> {
  const url =
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}` +
    `&lat=${SG_LAT}&lon=${SG_LON}&bbox=${SG_BBOX}&limit=8`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Search failed (${res.status})`);
  }

  const data = (await res.json()) as { features?: PhotonFeature[] };
  if (!Array.isArray(data.features)) return [];

  const sgFeatures = data.features.filter((f) => {
    const code = f.properties?.countrycode?.toUpperCase();
    const country = f.properties?.country?.toLowerCase();
    return code === 'SG' || country === 'singapore';
  });

  const featuresToUse = sgFeatures.length > 0 ? sgFeatures : data.features;

  const seen = new Set<string>();
  const results: PlaceSuggestion[] = [];

  for (let i = 0; i < featuresToUse.length && results.length < 5; i += 1) {
    const props = featuresToUse[i]?.properties;
    if (!props) continue;

    const streetLine = [props.housenumber, props.street].filter(Boolean).join(' ');
    const primary = props.name || streetLine || props.district || '';
    if (!primary) continue;

    const secondaryParts = [
      props.name && streetLine ? streetLine : null,
      props.district && props.district !== primary ? props.district : null,
      props.postcode ? `Singapore ${props.postcode}` : 'Singapore',
    ].filter((part): part is string => Boolean(part));

    const secondary = secondaryParts.join(', ');
    const fullLabel = secondary ? `${primary}, ${secondary}` : `${primary}, Singapore`;

    if (seen.has(fullLabel)) continue;
    seen.add(fullLabel);

    results.push({
      id: `${props.osm_id ?? i}-${fullLabel}`,
      primary,
      secondary,
      fullLabel,
    });
  }

  return results;
}

interface LocationAutocompleteProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export function LocationAutocomplete({
  value,
  onChangeText,
  placeholder = 'Search Singapore address, MRT, or landmark...',
}: LocationAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const skipNextFetchRef = useRef(false);

  useEffect(() => {
    const trimmed = value.trim();
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const hits = await searchPlaces(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(hits);
          setDropdownOpen(true);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const handleSelect = (item: PlaceSuggestion) => {
    skipNextFetchRef.current = true;
    onChangeText(item.fullLabel);
    setSuggestions([]);
    setDropdownOpen(false);
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.inputRow}>
        <Ionicons name="location-outline" size={18} color={Palette.seaweed} />
        <TextInput
          value={value}
          onChangeText={(text) => {
            onChangeText(text);
            if (text.trim().length < 2) {
              setSuggestions([]);
              setIsSearching(false);
              setDropdownOpen(false);
            } else {
              setDropdownOpen(true);
            }
          }}
          onFocus={() => {
            if (suggestions.length > 0) setDropdownOpen(true);
          }}
          placeholder={placeholder}
          placeholderTextColor={Palette.muted}
          style={styles.input}
        />
        {isSearching ? (
          <ActivityIndicator size="small" color={Palette.seaweed} />
        ) : value.length > 0 ? (
          <Pressable
            onPress={() => {
              onChangeText('');
              setSuggestions([]);
              setDropdownOpen(false);
            }}
            accessibilityLabel="Clear pickup location"
            style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}>
            <Ionicons name="close-circle" size={18} color={Palette.muted} />
          </Pressable>
        ) : null}
      </View>

      {dropdownOpen && suggestions.length > 0 ? (
        <View style={styles.dropdown}>
          {suggestions.map((item, idx) => (
            <Pressable
              key={item.id}
              onPress={() => handleSelect(item)}
              style={({ pressed }) => [
                styles.suggestionRow,
                idx < suggestions.length - 1 && styles.suggestionDivider,
                pressed && styles.suggestionPressed,
              ]}>
              <View style={styles.pinWrap}>
                <Ionicons name="location" size={15} color={Palette.seaweed} />
              </View>
              <View style={styles.suggestionTextWrap}>
                <Text style={styles.suggestionPrimary} numberOfLines={1}>
                  {item.primary}
                </Text>
                {item.secondary ? (
                  <Text style={styles.suggestionSecondary} numberOfLines={1}>
                    {item.secondary}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
    color: Palette.ink,
  },
  clearBtn: {
    padding: 4,
  },
  dropdown: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.mintLeaf,
    borderRadius: 12,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  suggestionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Palette.surfaceTint,
  },
  suggestionPressed: {
    backgroundColor: Palette.surfaceTint,
  },
  pinWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(89, 201, 165, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionTextWrap: {
    flex: 1,
    gap: 1,
  },
  suggestionPrimary: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.ink,
  },
  suggestionSecondary: {
    fontSize: 12,
    color: Palette.muted,
  },
  pressed: {
    opacity: 0.78,
  },
});
