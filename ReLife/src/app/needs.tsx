import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
  const {
    currentUser,
    items,
    requests,
    orgNeeds,
    addOrgNeed,
    createRequest,
    deleteRequest,
    updateRequestStatus,
    openAuthModal,
  } = useReLifeStore();
  const [tab, setTab] = useState<'browse' | 'requests'>('browse');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ItemCategory>('All');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [newNeedCategory, setNewNeedCategory] = useState<ItemCategory>('Furniture');
  const [newNeedTitle, setNewNeedTitle] = useState('');
  const [priorityPopup, setPriorityPopup] = useState<{
    itemTitle: string;
    deadline?: string;
  } | null>(null);

  const myRequests = currentUser
    ? requests.filter((req) => {
        if (req.requesterEmail === currentUser.email) return true;
        // Allow signed-in organisations to also review pending auto-matched organisation offers
        if (currentUser.accountType === 'organisation' && req.isAutoMatch) {
          return true;
        }
        return false;
      })
    : [];

  const handleAddOrgNeed = () => {
    if (!newNeedTitle.trim()) return;
    addOrgNeed({ category: newNeedCategory, needTitle: newNeedTitle });
    setBanner(`Posted organisation need for ${newNeedCategory}. Future donations will auto-match!`);
    setNewNeedTitle('');
  };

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

  const handleRequest = (itemId: string, title: string, deadline?: string) => {
    const note = notes[itemId] ?? '';

    const finalizeRequest = (accountType: 'user' | 'organisation') => {
      setNotes((prev) => ({ ...prev, [itemId]: '' }));
      setTab('requests');
      if (accountType === 'organisation') {
        setBanner(`Priority organisation request sent for "${title}".`);
      } else {
        setPriorityPopup({ itemTitle: title, deadline });
      }
    };

    if (!currentUser) {
      openAuthModal({
        defaultAccountType: 'organisation',
        reason: `Sign up or log in to request "${title}". Organisations get first priority before the deadline.`,
        onSuccess: (user) => {
          const ok = createRequest(itemId, note, user);
          if (ok) {
            finalizeRequest(user.accountType);
          }
        },
      });
      return;
    }

    const ok = createRequest(itemId, note);
    if (ok) {
      finalizeRequest(currentUser.accountType);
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
                My Requests ({myRequests.length})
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
                      {item.photoUri ? (
                        <Image
                          source={{ uri: item.photoUri }}
                          style={styles.cardThumb}
                          contentFit="cover"
                        />
                      ) : null}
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
                              onPress={() =>
                                handleRequest(item.id, item.title, item.clearByDeadline)
                              }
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
              ) : (
                <View style={styles.sectionBody}>
                  {currentUser.accountType === 'organisation' ? (
                    <View style={styles.orgNeedCard}>
                      <Text style={styles.orgNeedTitle}>
                        Post an Organisation Need (Auto-Match)
                      </Text>
                      <Text style={styles.metaText}>
                        When a donor publishes a matching category, it will auto-match here as
                        pending for your confirmation. ({orgNeeds.length} active org needs)
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipRow}>
                        {CATEGORIES.filter((c): c is ItemCategory => c !== 'All').map((cat) => {
                          const active = newNeedCategory === cat;
                          return (
                            <Pressable
                              key={cat}
                              onPress={() => setNewNeedCategory(cat)}
                              style={[styles.chip, active && styles.chipActive]}>
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {cat}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                      <View style={styles.requestForm}>
                        <TextInput
                          value={newNeedTitle}
                          onChangeText={setNewNeedTitle}
                          placeholder="What does your organisation need?"
                          placeholderTextColor={Palette.muted}
                          style={styles.noteInput}
                        />
                        <Pressable
                          onPress={handleAddOrgNeed}
                          style={({ pressed }) => [
                            styles.requestBtn,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.requestBtnText}>Post Need</Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : null}

                  {myRequests.length === 0 ? (
                    <View style={styles.emptyBox}>
                      <Text style={styles.emptyText}>
                        You have not requested any items yet.
                      </Text>
                      <Pressable
                        onPress={() => setTab('browse')}
                        style={styles.primaryPillBtn}>
                        <Text style={styles.primaryPillBtnText}>Browse Available Items</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.cardList}>
                      {myRequests.map((req) => (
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

                          {req.isAutoMatch ? (
                            <View style={styles.autoMatchBadge}>
                              <Ionicons name="sparkles" size={12} color={Palette.white} />
                              <Text style={styles.autoMatchBadgeText}>
                                Auto-Matched Donation
                              </Text>
                            </View>
                          ) : null}

                          {req.message ? (
                            <Text style={styles.quote}>&ldquo;{req.message}&rdquo;</Text>
                          ) : null}

                          {req.isAutoMatch &&
                          req.status === 'pending' &&
                          currentUser.accountType === 'organisation' ? (
                            <View style={styles.orgDecisionRow}>
                              <Pressable
                                onPress={() => {
                                  updateRequestStatus(req.id, 'approved');
                                  setBanner(
                                    `Accepted auto-matched donation "${req.itemTitle}"!`
                                  );
                                }}
                                style={({ pressed }) => [
                                  styles.acceptMatchBtn,
                                  pressed && styles.pressed,
                                ]}>
                                <Ionicons
                                  name="checkmark-circle-outline"
                                  size={16}
                                  color={Palette.white}
                                />
                                <Text style={styles.acceptMatchText}>
                                  Continue &amp; Claim
                                </Text>
                              </Pressable>
                              <Pressable
                                onPress={() => {
                                  updateRequestStatus(req.id, 'declined');
                                  setBanner(
                                    `Declined auto-matched donation "${req.itemTitle}".`
                                  );
                                }}
                                style={({ pressed }) => [
                                  styles.declineMatchBtn,
                                  pressed && styles.pressed,
                                ]}>
                                <Text style={styles.declineMatchText}>Decline</Text>
                              </Pressable>
                            </View>
                          ) : (
                            <View style={styles.requestFooterRow}>
                              <Text style={[styles.metaText, { flex: 1 }]}>
                                {req.requesterType === 'organisation'
                                  ? 'Organisation Priority'
                                  : 'Individual Queue (after deadline)'}
                              </Text>
                              <Pressable
                                onPress={() => {
                                  deleteRequest(req.id);
                                  setBanner(`Deleted request for "${req.itemTitle}".`);
                                }}
                                style={({ pressed }) => [
                                  styles.deleteReqBtn,
                                  pressed && styles.pressed,
                                ]}>
                                <Ionicons
                                  name="trash-outline"
                                  size={14}
                                  color={Palette.danger}
                                />
                                <Text style={styles.deleteReqBtnText}>Delete Request</Text>
                              </Pressable>
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={Boolean(priorityPopup)}
        transparent
        animationType="fade"
        onRequestClose={() => setPriorityPopup(null)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPriorityPopup(null)}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons name="heart-outline" size={28} color={Palette.seaweed} />
            </View>
            <Text style={styles.modalTitle}>Request Submitted</Text>
            <Text style={styles.modalBody}>
              Thank you for requesting{' '}
              <Text style={styles.modalBold}>
                &ldquo;{priorityPopup?.itemTitle}&rdquo;
              </Text>
              . Please note that priority is given to registered organisations such as
              orphanages, children&apos;s homes, and shelters.
            </Text>
            <Text style={styles.modalBody}>
              If no organisation selects this item by{' '}
              <Text style={styles.modalBold}>
                {priorityPopup?.deadline || 'the donation deadline'}
              </Text>
              , your request may be approved for you.
            </Text>
            <Pressable
              onPress={() => setPriorityPopup(null)}
              style={({ pressed }) => [styles.modalBtn, pressed && styles.pressed]}>
              <Text style={styles.modalBtnText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  cardThumb: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    marginBottom: 4,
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
  requestFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  deleteReqBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.dangerBg,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  deleteReqBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.danger,
  },
  orgNeedCard: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.mintLeaf,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  orgNeedTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.ink,
  },
  autoMatchBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.seaweed,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  autoMatchBadgeText: {
    color: Palette.white,
    fontSize: 11,
    fontWeight: '700',
  },
  orgDecisionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  acceptMatchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Palette.seaweed,
    paddingVertical: 10,
    borderRadius: 999,
  },
  acceptMatchText: {
    color: Palette.white,
    fontSize: 13,
    fontWeight: '600',
  },
  declineMatchBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineMatchText: {
    color: Palette.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 46, 39, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: Palette.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 22,
    gap: 12,
    alignItems: 'center',
  },
  modalIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(89, 201, 165, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: Fonts.serif,
    fontSize: 22,
    fontWeight: '700',
    color: Palette.ink,
    textAlign: 'center',
  },
  modalBody: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.muted,
    textAlign: 'center',
  },
  modalBold: {
    fontWeight: '700',
    color: Palette.ink,
  },
  modalBtn: {
    backgroundColor: Palette.seaweed,
    paddingVertical: 13,
    paddingHorizontal: 28,
    borderRadius: 999,
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: 4,
  },
  modalBtnText: {
    color: Palette.white,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
