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
import { openInGoogleMaps } from '@/utils/maps';

type SgRegion = 'All' | 'Central' | 'East' | 'West' | 'North' | 'North-East';

interface RecycleSpot {
  id: string;
  name: string;
  address: string;
  region: Exclude<SgRegion, 'All'>;
  accepts: string;
  lat: number;
  lng: number;
}

const REGIONS: SgRegion[] = ['All', 'Central', 'East', 'West', 'North', 'North-East'];

const SG_RECYCLE_SPOTS: RecycleSpot[] = [
  {
    id: 'sg-plaza-sing',
    name: 'ALBA E-Waste Bin @ Plaza Singapura',
    address: '68 Orchard Rd, Plaza Singapura, Singapore 238839',
    region: 'Central',
    accepts: 'Small electronics, cables, batteries, bulbs',
    lat: 1.3007,
    lng: 103.845,
  },
  {
    id: 'sg-tpy-tzuchi',
    name: 'Tzu Chi Recycling Point @ Toa Payoh',
    address: 'Blk 177 Toa Payoh Central, Singapore 310177',
    region: 'Central',
    accepts: 'Paper, plastics, clothes, small appliances',
    lat: 1.3338,
    lng: 103.8485,
  },
  {
    id: 'sg-city-square',
    name: 'Cloop Textile Recycling Bin @ City Square Mall',
    address: '180 Kitchener Rd, City Square Mall, Singapore 208539',
    region: 'Central',
    accepts: 'Clean clothes, bags, shoes, linens',
    lat: 1.3114,
    lng: 103.8566,
  },
  {
    id: 'sg-tampines-hub',
    name: 'Our Tampines Hub Eco-Community Recycling',
    address: '1 Tampines Walk, Our Tampines Hub, Singapore 528523',
    region: 'East',
    accepts: 'E-waste, recyclables, textiles, ink cartridges',
    lat: 1.3529,
    lng: 103.9403,
  },
  {
    id: 'sg-bedok-cft',
    name: 'Cash-for-Trash Station @ Bedok North',
    address: 'Blk 216 Bedok North Street 1, Singapore 460216',
    region: 'East',
    accepts: 'Cardboard, metals, old newspapers, plastics',
    lat: 1.3269,
    lng: 103.9329,
  },
  {
    id: 'sg-jurong-point',
    name: 'ALBA E-Waste Bin @ Jurong Point',
    address: '1 Jurong West Central 2, Jurong Point, Singapore 648886',
    region: 'West',
    accepts: 'ICT devices, chargers, batteries, lamps',
    lat: 1.3397,
    lng: 103.7067,
  },
  {
    id: 'sg-clementi-mall',
    name: 'Recycling Corner @ The Clementi Mall',
    address: '3155 Commonwealth Ave W, Singapore 129588',
    region: 'West',
    accepts: 'Plastics, paper, e-waste, batteries',
    lat: 1.315,
    lng: 103.7644,
  },
  {
    id: 'sg-causeway-point',
    name: 'ALBA E-Waste & Recycling @ Causeway Point',
    address: '1 Woodlands Square, Causeway Point, Singapore 738099',
    region: 'North',
    accepts: 'Electronics, batteries, general recyclables',
    lat: 1.436,
    lng: 103.7861,
  },
  {
    id: 'sg-waterway-point',
    name: 'Recycling Drop-Off @ Waterway Point',
    address: '83 Punggol Central, Waterway Point, Singapore 828761',
    region: 'North-East',
    accepts: 'E-waste, textiles, paper, plastic containers',
    lat: 1.4067,
    lng: 103.9022,
  },
];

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

interface RecycleLocationsPickerProps {
  selectedLocation: string;
  onSelectLocation: (fullLocation: string) => void;
}

export function RecycleLocationsPicker({
  selectedLocation,
  onSelectLocation,
}: RecycleLocationsPickerProps) {
  const [region, setRegion] = useState<SgRegion>('All');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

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

      // Automatically select the nearest recycling drop-off
      let nearest = SG_RECYCLE_SPOTS[0];
      let bestDist = Infinity;
      for (const spot of SG_RECYCLE_SPOTS) {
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
    const url = userCoords
      ? `https://www.google.com/maps/search/recycling+bin/@${userCoords.lat},${userCoords.lng},15z`
      : 'https://www.google.com/maps/search/recycling+bin+Singapore';
    Linking.openURL(url).catch(() => {});
  };

  const visibleSpots = useMemo(() => {
    const filtered =
      region === 'All'
        ? SG_RECYCLE_SPOTS
        : SG_RECYCLE_SPOTS.filter((spot) => spot.region === region);

    if (!userCoords) {
      return filtered.map((spot) => ({ spot, distanceKm: null as number | null }));
    }

    return filtered
      .map((spot) => ({
        spot,
        distanceKm: getDistanceKm(userCoords.lat, userCoords.lng, spot.lat, spot.lng),
      }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }, [region, userCoords]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Ionicons name="leaf" size={16} color={Palette.seaweed} />
        <Text style={styles.heading}>Nearby Singapore Recycling Drop-Offs</Text>
      </View>
      <Text style={styles.subtext}>
        Use your current location to sort by nearest drop-off, or tap any spot below.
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
          <Text style={styles.gpsBtnSecondaryText}>Nearest Bins</Text>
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
                    name={isSelected ? 'checkmark-circle' : 'location-outline'}
                    size={17}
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
              <Text style={styles.spotAccepts}>Accepts: {spot.accepts}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
    paddingLeft: 23,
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
    paddingLeft: 23,
  },
  spotAccepts: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0F6B58',
    paddingLeft: 23,
  },
  pressed: {
    opacity: 0.78,
  },
});
