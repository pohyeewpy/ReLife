import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Palette } from '@/constants/theme';
import { ItemCategory } from '@/context/relife-store';
import { PathSuitability } from '@/services/gemini-analyser';
import { openInGoogleMaps } from '@/utils/maps';

type SgRegion = 'All' | 'Central' | 'East' | 'West' | 'North' | 'North-East';

interface RepairSpot {
  id: string;
  name: string;
  address: string;
  region: Exclude<SgRegion, 'All'>;
  specialties: string;
  categories: ItemCategory[];
  lat: number;
  lng: number;
}

const REGIONS: SgRegion[] = ['All', 'Central', 'East', 'West', 'North', 'North-East'];

const NON_REPAIRABLE_KEYWORDS = [
  'bottle',
  'tumbler',
  'mug',
  'cup',
  'container',
  'tupperware',
  'jar',
  'packaging',
  'box',
  'book',
  'magazine',
  'notebook',
  'paper',
  'plastic',
  'glass',
  'toy',
  'plush',
];

const SG_REPAIR_SPOTS: RepairSpot[] = [
  {
    id: 'rep-sim-lim',
    name: 'Sim Lim Square Electronics Repair',
    address: '1 Rochor Canal Rd, Sim Lim Square, Singapore 188504',
    region: 'Central',
    specialties: 'Laptops, phones, speakers, cables, small electronics',
    categories: ['Electronics'],
    lat: 1.303,
    lng: 103.853,
  },
  {
    id: 'rep-tpy-tailor',
    name: 'Toa Payoh Central Alteration & Cobbler',
    address: 'Blk 177 Toa Payoh Central, Singapore 310177',
    region: 'Central',
    specialties: 'Clothing zippers, hems, bags, shoes, leather goods',
    categories: ['Clothing'],
    lat: 1.3338,
    lng: 103.8485,
  },
  {
    id: 'rep-decathlon-kallang',
    name: 'Decathlon Workshop @ Singapore Lab (Kallang)',
    address: '230 Stadium Blvd, Singapore 397799',
    region: 'Central',
    specialties: 'Bicycles, scooters, sports & outdoor gear',
    categories: ['Sports & Outdoors'],
    lat: 1.3046,
    lng: 103.8794,
  },
  {
    id: 'rep-kopitiam-jurong',
    name: 'Repair Kopitiam @ Jurong West',
    address: 'Blk 652 Jurong West St 61, Singapore 640652',
    region: 'West',
    specialties: 'Community free repair: appliances, fabric, mechanical items',
    categories: ['Electronics', 'Clothing', 'Furniture'],
    lat: 1.3371,
    lng: 103.6976,
  },
  {
    id: 'rep-kopitiam-tampines',
    name: 'Repair Kopitiam @ Tampines West CC',
    address: '5 Tampines Ave 3, Singapore 529705',
    region: 'East',
    specialties: 'Home appliances, clothes, small furniture fixes',
    categories: ['Electronics', 'Clothing', 'Furniture'],
    lat: 1.3456,
    lng: 103.9355,
  },
  {
    id: 'rep-bedok-central',
    name: 'Bedok Central Hardware & Appliance Fix',
    address: 'Blk 209 New Upper Changi Rd, Singapore 460209',
    region: 'East',
    specialties: 'Fans, kettles, lamps, small furniture & hardware',
    categories: ['Electronics', 'Furniture'],
    lat: 1.3248,
    lng: 103.9306,
  },
  {
    id: 'rep-woodlands-cc',
    name: 'Repair Kopitiam @ Woodlands',
    address: '1 Woodlands St 81, Singapore 738526',
    region: 'North',
    specialties: 'Community repair: fans, clothes, small electronics',
    categories: ['Electronics', 'Clothing'],
    lat: 1.4397,
    lng: 103.7889,
  },
  {
    id: 'rep-punggol-cc',
    name: 'One Punggol Community Repair Corner',
    address: '1 Punggol Dr, One Punggol, Singapore 828629',
    region: 'North-East',
    specialties: 'Small appliances, garments, wooden household items',
    categories: ['Electronics', 'Clothing', 'Furniture'],
    lat: 1.4084,
    lng: 103.9048,
  },
];

function getMapsSearchQuery(category: ItemCategory): string {
  switch (category) {
    case 'Electronics':
      return 'electronics+repair+shop';
    case 'Clothing':
      return 'tailor+alteration+repair';
    case 'Furniture':
      return 'furniture+repair+workshop';
    case 'Sports & Outdoors':
      return 'bicycle+sports+repair+shop';
    default:
      return 'repair+shop';
  }
}

function getDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

interface RepairLocationsPickerProps {
  category: ItemCategory;
  itemTitle?: string;
  repairSuitability?: PathSuitability;
  selectedLocation: string;
  onSelectLocation: (fullLocation: string) => void;
}

export function RepairLocationsPicker({
  category,
  itemTitle = '',
  repairSuitability,
  selectedLocation,
  onSelectLocation,
}: RepairLocationsPickerProps) {
  const [region, setRegion] = useState<SgRegion>('All');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const lowerTitle = itemTitle.toLowerCase();
  const matchesNonRepairableKeyword = NON_REPAIRABLE_KEYWORDS.some((kw) =>
    lowerTitle.includes(kw)
  );

  const relevantSpots = useMemo(() => {
    if (
      repairSuitability === 'Not Ideal' ||
      category === 'Books' ||
      category === 'Other' ||
      matchesNonRepairableKeyword
    ) {
      return [];
    }
    return SG_REPAIR_SPOTS.filter((spot) => spot.categories.includes(category));
  }, [category, repairSuitability, matchesNonRepairableKeyword]);

  const visibleSpots = useMemo(() => {
    const filtered =
      region === 'All'
        ? relevantSpots
        : relevantSpots.filter((spot) => spot.region === region);

    if (!userCoords) {
      return filtered.map((spot) => ({ spot, distanceKm: null as number | null }));
    }

    return filtered
      .map((spot) => ({
        spot,
        distanceKm: getDistanceKm(userCoords.lat, userCoords.lng, spot.lat, spot.lng),
      }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }, [relevantSpots, region, userCoords]);

  if (relevantSpots.length === 0) {
    return (
      <View style={styles.notApplicableCard}>
        <Ionicons name="information-circle-outline" size={20} color={Palette.muted} />
        <View style={styles.notApplicableTextWrap}>
          <Text style={styles.notApplicableTitle}>No repair shop needed</Text>
          <Text style={styles.notApplicableSub}>
            Repair isn&apos;t typically applicable for this item. Consider Reuse, Donate, or
            Recycle instead.
          </Text>
        </View>
      </View>
    );
  }

  const handleFindNearest = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Location permission denied. You can still filter by region below.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setUserCoords(coords);
      setRegion('All');

      let nearest = relevantSpots[0];
      let bestDist = Infinity;
      for (const spot of relevantSpots) {
        const d = getDistanceKm(coords.lat, coords.lng, spot.lat, spot.lng);
        if (d < bestDist) {
          bestDist = d;
          nearest = spot;
        }
      }
      onSelectLocation(`${nearest.name} — ${nearest.address}`);
    } catch {
      setLocationError('Could not read GPS location. Filter by region or open Google Maps below.');
    } finally {
      setLocating(false);
    }
  };

  const handleOpenNearestInMaps = () => {
    const q = getMapsSearchQuery(category);
    const url = userCoords
      ? `https://www.google.com/maps/search/${q}/@${userCoords.lat},${userCoords.lng},15z`
      : `https://www.google.com/maps/search/${q}+Singapore`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Ionicons name="construct-outline" size={16} color={Palette.seaweed} />
        <Text style={styles.heading}>Relevant Singapore Repair Spots ({category})</Text>
      </View>
      <Text style={styles.subtext}>
        Showing workshops that repair {category.toLowerCase()} items near you.
      </Text>

      <View style={styles.gpsRow}>
        <Pressable
          onPress={handleFindNearest}
          disabled={locating}
          style={({ pressed }) => [styles.gpsBtnPrimary, pressed && styles.pressed]}>
          {locating ? (
            <ActivityIndicator size="small" color={Palette.white} />
          ) : (
            <Ionicons name="locate" size={16} color={Palette.white} />
          )}
          <Text style={styles.gpsBtnPrimaryText}>
            {locating
              ? 'Finding nearest...'
              : userCoords
                ? 'Sorted by Nearest'
                : 'Find Nearest to Me'}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleOpenNearestInMaps}
          style={({ pressed }) => [styles.gpsBtnSecondary, pressed && styles.pressed]}>
          <Ionicons name="map-outline" size={15} color={Palette.seaweed} />
          <Text style={styles.gpsBtnSecondaryText}>Repair Maps</Text>
        </Pressable>
      </View>

      {locationError ? <Text style={styles.errorText}>{locationError}</Text> : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.regionRow}>
        {REGIONS.map((r) => {
          const active = region === r;
          return (
            <Pressable
              key={r}
              onPress={() => setRegion(r)}
              style={[styles.regionPill, active && styles.regionPillActive]}>
              <Text style={[styles.regionText, active && styles.regionTextActive]}>
                {r}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {visibleSpots.length === 0 ? (
        <Text style={styles.emptyRegionText}>
          No matching {category.toLowerCase()} repair spots listed in {region}. Try &ldquo;All&rdquo;
          or tap Repair Maps.
        </Text>
      ) : (
        <View style={styles.spotList}>
          {visibleSpots.map(({ spot, distanceKm }, index) => {
            const fullValue = `${spot.name} — ${spot.address}`;
            const isSelected = selectedLocation === fullValue;
            return (
              <Pressable
                key={spot.id}
                onPress={() => onSelectLocation(fullValue)}
                style={({ pressed }) => [
                  styles.spotCard,
                  isSelected && styles.spotCardSelected,
                  pressed && styles.pressed,
                ]}>
                <View style={styles.spotTopRow}>
                  <View style={styles.spotTitleWrap}>
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'construct-outline'}
                      size={16}
                      color={isSelected ? Palette.seaweed : Palette.muted}
                    />
                    <Text style={styles.spotName}>{spot.name}</Text>
                  </View>
                  <Pressable
                    onPress={() => openInGoogleMaps(spot.address)}
                    accessibilityLabel={`Open ${spot.name} in Google Maps`}
                    style={({ pressed: mapPressed }) => [
                      styles.mapBtn,
                      mapPressed && styles.pressed,
                    ]}>
                    <Ionicons name="navigate-outline" size={14} color={Palette.seaweed} />
                    <Text style={styles.mapBtnText}>Maps</Text>
                  </Pressable>
                </View>

                {distanceKm !== null ? (
                  <View style={styles.distanceRow}>
                    <View
                      style={[
                        styles.distanceBadge,
                        index === 0 && styles.distanceBadgeNearest,
                      ]}>
                      <Text
                        style={[
                          styles.distanceText,
                          index === 0 && styles.distanceTextNearest,
                        ]}>
                        {index === 0
                          ? `Nearest · ${distanceKm.toFixed(1)} km away`
                          : `${distanceKm.toFixed(1)} km away`}
                      </Text>
                    </View>
                  </View>
                ) : null}

                <Text style={styles.spotAddress}>{spot.address}</Text>
                <Text style={styles.spotSpecialties}>{spot.specialties}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notApplicableCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 14,
    padding: 14,
  },
  notApplicableTextWrap: {
    flex: 1,
    gap: 3,
  },
  notApplicableTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
  },
  notApplicableSub: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.muted,
  },
  container: {
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.mintLeaf,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heading: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.ink,
  },
  subtext: {
    fontSize: 13,
    color: Palette.muted,
    marginTop: -4,
  },
  gpsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  gpsBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Palette.seaweed,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  gpsBtnPrimaryText: {
    color: Palette.white,
    fontSize: 13,
    fontWeight: '600',
  },
  gpsBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Palette.white,
    borderWidth: 1.5,
    borderColor: Palette.seaweed,
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 999,
  },
  gpsBtnSecondaryText: {
    color: Palette.seaweed,
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
    color: Palette.danger,
    fontWeight: '500',
  },
  regionRow: {
    gap: 6,
    paddingVertical: 2,
  },
  regionPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  regionPillActive: {
    backgroundColor: Palette.seaweed,
    borderColor: Palette.seaweed,
  },
  regionText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.muted,
  },
  regionTextActive: {
    color: Palette.white,
  },
  emptyRegionText: {
    fontSize: 13,
    color: Palette.muted,
    paddingVertical: 4,
  },
  spotList: {
    gap: 8,
  },
  spotCard: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  spotCardSelected: {
    borderColor: Palette.seaweed,
    borderWidth: 1.5,
    backgroundColor: 'rgba(89, 201, 165, 0.12)',
  },
  spotTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  spotTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spotName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
  },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  mapBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  distanceRow: {
    paddingLeft: 22,
    marginTop: 2,
  },
  distanceBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 188, 175, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  distanceBadgeNearest: {
    backgroundColor: Palette.seaweed,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#006B64',
  },
  distanceTextNearest: {
    color: Palette.white,
  },
  spotAddress: {
    fontSize: 12,
    color: Palette.muted,
    paddingLeft: 22,
  },
  spotSpecialties: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0F6B58',
    paddingLeft: 22,
  },
  pressed: {
    opacity: 0.78,
  },
});
