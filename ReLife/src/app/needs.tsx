import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RelifeHeader } from '@/components/relife-header';
import { Fonts, MaxContentWidth, Palette } from '@/constants/theme';
import { ItemCategory, useReLifeStore } from '@/context/relife-store';
import { openInGoogleMaps } from '@/utils/maps';

const CATEGORIES: ('All' | ItemCategory)[] = [
  'All',
  'Furniture',
  'Electronics',
  'Clothing',
  'Books',
  'Sports & Outdoors',
  'Other',
];

export default function NeedsScreen() {
  const router = useRouter();
  const { currentUser, items, requests, createRequest, openAuthModal } = useReLifeStore();
  const [tab, setTab] = useState<'browse' | 'requests'>('browse');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ItemCategory>('All');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const availableItems = items.filter((item) => {
    if (item.status !== 'available' || item.intent !== 'Donate') return false;
    if (category !== 'All' && item.category !== category) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleRequest = (itemId: string, title: string) => {
    const note = notes[itemId] ?? '';

    if (!currentUser) {
      openAuthModal({
        defaultAccountType: 'organisation',
        reason: `Sign up or log in to request "${title}". Organisations get first priority before the deadline.`,
        onSuccess: (user) => {
          const ok = createRequest(itemId, note, user);
          if (ok) {
            setNotes((prev) => ({ ...prev, [itemId]: '' }));
            setBanner(
              user.accountType === 'organisation'
                ? `Priority organisation request sent for "${title}".`
                : `Request queued for "${title}". Organisations have priority before the deadline.`
            );
            setTab('requests');
          }
        },
      });
      return;
    }

    const ok = createRequest(itemId, note);
    if (ok) {
      setNotes((prev) => ({ ...prev, [itemId]: '' }));
      setBanner(
        currentUser.accountType === 'organisation'
          ? `Priority organisation request sent for "${title}".`
          : `Request queued for "${title}". Organisations have priority before the deadline.`
      );
      setTab('requests');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <RelifeHeader />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <Text style={styles.pageTitle}>Needs &amp; Available Items</Text>
          <Text style={styles.pageSubtitle}>
            Browse community items or track requests you&apos;ve sent.
          </Text>

          <View style={styles.segmentRow}>
            <Pressable
              onPress={() => setTab('browse')}
              style={[styles.segmentBtn, tab === 'browse' && styles.segmentBtnActive]}>
              <Text
                style={[
                  styles.segmentText,
                  tab === 'browse' && styles.segmentTextActive,
                ]}>
                Available ({items.filter((i) => i.status === 'available' && i.intent === 'Donate').length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('requests')}
              style={[styles.segmentBtn, tab === 'requests' && styles.segmentBtnActive]}>
              <Text
                style={[
                  styles.segmentText,
                  tab === 'requests' && styles.segmentTextActive,
                ]}>
                My Requests ({requests.length})
              </Text>
            </Pressable>
          </View>

          {banner ? (
            <View style={styles.banner}>
              <Ionicons name="checkmark-circle" size={18} color={Palette.seaweed} />
              <Text style={styles.bannerText}>{banner}</Text>
              <Pressable onPress={() => setBanner(null)}>
                <Ionicons name="close" size={18} color={Palette.muted} />
              </Pressable>
            </View>
          ) : null}

          {tab === 'browse' ? (
            <View style={styles.sectionBody}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={Palette.muted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search items or locations..."
                  placeholderTextColor={Palette.muted}
                  style={styles.searchInput}
                />
                {query ? (
                  <Pressable onPress={() => setQuery('')}>
                    <Ionicons name="close-circle" size={18} color={Palette.muted} />
                  </Pressable>
                ) : null}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}>
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[styles.chip, active && styles.chipActive]}>
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {availableItems.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    No available items match your search right now.
                  </Text>
                </View>
              ) : (
                <View style={styles.cardList}>
                  {availableItems.map((item) => (
                    <View key={item.id} style={styles.card}>
                      <View style={styles.cardTop}>
                        <View style={styles.mintBadge}>
                          <Text style={styles.mintBadgeText}>{item.intent}</Text>
                        </View>
                        <Text style={styles.metaText}>{item.category}</Text>
                      </View>

                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.description}>
                        {item.description || 'No description provided.'}
                      </Text>
                      <Text style={styles.metaText}>
                        Condition: {item.condition} &middot; Published by {item.publisherName}
                      </Text>

                      {item.clearByDeadline ? (
                        <View style={styles.deadlinePill}>
                          <Ionicons name="time-outline" size={14} color={Palette.seaweed} />
                          <Text style={styles.deadlinePillText}>
                            Aim to clear by {item.clearByDeadline}
                          </Text>
                        </View>
                      ) : null}

                      {item.location ? (
                        <Pressable
                          onPress={() => openInGoogleMaps(item.location)}
                          style={({ pressed }) => [styles.mapPill, pressed && styles.pressed]}>
                          <Ionicons name="location-outline" size={15} color={Palette.seaweed} />
                          <Text style={styles.mapPillText} numberOfLines={1}>
                            {item.location} (Google Maps)
                          </Text>
                          <Ionicons
                            name="open-outline"
                            size={13}
                            color={Palette.seaweed}
                          />
                        </Pressable>
                      ) : null}

                      {currentUser && item.publisherEmail === currentUser.email ? (
                        <View style={styles.ownerBar}>
                          <Text style={styles.ownerText}>You posted this donation</Text>
                          <Pressable
                            onPress={() => router.navigate('/give')}
                            style={({ pressed }) => [
                              styles.ownerEditBtn,
                              pressed && styles.pressed,
                            ]}>
                            <Ionicons name="create-outline" size={14} color={Palette.seaweed} />
                            <Text style={styles.ownerEditText}>Manage / Edit</Text>
                          </Pressable>
                        </View>
                      ) : (
                        <View style={styles.requestBlock}>
                          <Text style={styles.priorityHintText}>
                            {currentUser?.accountType === 'organisation'
                              ? 'Organisation priority: your request is reviewed first.'
                              : 'Organisations get priority until the deadline; if unclaimed, individuals are next.'}
                          </Text>
                          <View style={styles.requestForm}>
                            <TextInput
                              value={notes[item.id] ?? ''}
                              onChangeText={(text) =>
                                setNotes((prev) => ({ ...prev, [item.id]: text }))
                              }
                              placeholder="Add a short note (pickup time)..."
                              placeholderTextColor={Palette.muted}
                              style={styles.noteInput}
                            />
                            <Pressable
                              onPress={() => handleRequest(item.id, item.title)}
                              style={({ pressed }) => [
                                styles.requestBtn,
                                pressed && styles.pressed,
                              ]}>
                              <Text style={styles.requestBtnText}>
                                {currentUser?.accountType === 'organisation'
                                  ? 'Priority Request'
                                  : 'Request'}
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View style={styles.sectionBody}>
              {!currentUser ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    Sign up or log in to request items and track your requests.
                  </Text>
                  <Pressable
                    onPress={() =>
                      openAuthModal({
                        defaultAccountType: 'organisation',
                        reason: 'Sign up or log in as an Organisation to track item requests.',
                      })
                    }
                    style={styles.primaryPillBtn}>
                    <Text style={styles.primaryPillBtnText}>Sign up / Log in</Text>
                  </Pressable>
                </View>
              ) : requests.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>You have not requested any items yet.</Text>
                  <Pressable onPress={() => setTab('browse')} style={styles.primaryPillBtn}>
                    <Text style={styles.primaryPillBtnText}>Browse Available Items</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.cardList}>
                  {requests.map((req) => (
                    <View key={req.id} style={styles.card}>
                      <View style={styles.cardTop}>
                        <Text style={styles.cardTitle}>{req.itemTitle}</Text>
                        <View
                          style={[
                            styles.statusBadge,
                            req.status === 'approved'
                              ? styles.badgeApproved
                              : req.status === 'declined'
                                ? styles.badgeDeclined
                                : styles.badgePending,
                          ]}>
                          <Text
                            style={[
                              styles.statusText,
                              req.status === 'declined' && { color: Palette.danger },
                            ]}>
                            {req.status}
                          </Text>
                        </View>
                      </View>
                      {req.message ? (
                        <Text style={styles.quote}>&ldquo;{req.message}&rdquo;</Text>
                      ) : null}
                      <Text style={styles.metaText}>
                        Requested by {req.requesterName} &middot;{' '}
                        {req.requesterType === 'organisation'
                          ? 'Organisation Priority'
                          : 'Individual Queue (after deadline)'}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.white,
  },
  scroll: {
    flex: 1,
    backgroundColor: Palette.surfaceTint,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 36,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: 14,
  },
  pageTitle: {
    fontFamily: Fonts.serif,
    fontSize: 28,
    fontWeight: '700',
    color: Palette.ink,
  },
  pageSubtitle: {
    fontSize: 15,
    color: Palette.muted,
    marginTop: -6,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Palette.seaweed,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.muted,
  },
  segmentTextActive: {
    color: Palette.white,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.mintLeaf,
    borderRadius: 12,
    padding: 12,
  },
  bannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: Palette.ink,
  },
  sectionBody: {
    gap: 14,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Palette.ink,
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipActive: {
    backgroundColor: Palette.lightSeaGreen,
    borderColor: Palette.lightSeaGreen,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  chipTextActive: {
    color: Palette.white,
  },
  cardList: {
    gap: 12,
  },
  card: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 14,
    padding: 16,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mintBadge: {
    backgroundColor: Palette.mintLeaf,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  mintBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.ink,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.ink,
    flexShrink: 1,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: Palette.ink,
  },
  metaText: {
    fontSize: 13,
    color: Palette.muted,
  },
  deadlinePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(89, 201, 165, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  deadlinePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.ink,
  },
  mapPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 2,
    maxWidth: '100%',
  },
  mapPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.seaweed,
    flexShrink: 1,
  },
  quote: {
    fontSize: 14,
    fontStyle: 'italic',
    color: Palette.ink,
  },
  requestBlock: {
    gap: 6,
    marginTop: 8,
  },
  priorityHintText: {
    fontSize: 12,
    color: Palette.muted,
  },
  ownerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.surfaceTint,
  },
  ownerText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  ownerEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Palette.seaweed,
    backgroundColor: Palette.surfaceTint,
  },
  ownerEditText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  requestForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteInput: {
    flex: 1,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: Palette.ink,
  },
  requestBtn: {
    backgroundColor: Palette.seaweed,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  requestBtnText: {
    color: Palette.white,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Palette.mintLeaf,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    color: Palette.muted,
    textAlign: 'center',
  },
  primaryPillBtn: {
    backgroundColor: Palette.seaweed,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  primaryPillBtnText: {
    color: Palette.white,
    fontSize: 14,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeApproved: {
    backgroundColor: Palette.mintLeaf,
  },
  badgePending: {
    backgroundColor: 'rgba(0, 188, 175, 0.18)',
  },
  badgeDeclined: {
    backgroundColor: Palette.dangerBg,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.ink,
    textTransform: 'capitalize',
  },
  pressed: {
    opacity: 0.78,
  },
});
