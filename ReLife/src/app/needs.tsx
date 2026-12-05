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
  const {
    currentUser,
    items,
    requests,
    categoryRequests,
    createRequest,
    updateRequestMessage,
    cancelRequest,
    deleteRequest,
    toggleCategoryRequestStatus,
    deleteCategoryRequest,
    openAuthModal,
  } = useReLifeStore();
  const [tab, setTab] = useState<'browse' | 'wanted' | 'requests'>('browse');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ItemCategory>('All');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [requestFilter, setRequestFilter] = useState<
    'all' | 'pending' | 'approved' | 'declined' | 'cancelled'
  >('all');
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(null);
  const [editingRequestId, setEditingRequestId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');

  const filteredRequests = requests.filter((r) =>
    requestFilter === 'all' ? true : r.status === requestFilter
  );

  const handleSaveEditNote = (requestId: string) => {
    updateRequestMessage(requestId, editNoteText);
    setEditingRequestId(null);
    setEditNoteText('');
    setBanner('Pickup note updated.');
  };

  const handleCancelRequest = (requestId: string, itemTitle: string) => {
    cancelRequest(requestId);
    if (editingRequestId === requestId) {
      setEditingRequestId(null);
    }
    setBanner(`Request for "${itemTitle}" was cancelled.`);
  };

  const handleDeleteRequest = (requestId: string, itemTitle: string) => {
    deleteRequest(requestId);
    if (expandedRequestId === requestId) {
      setExpandedRequestId(null);
    }
    setBanner(`Removed "${itemTitle}" from your request history.`);
  };

  const availableItems = items.filter((item) => {
    if (item.status !== 'available') return false;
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
        reason: `Sign up or log in to request "${title}".`,
        onSuccess: (user) => {
          const ok = createRequest(itemId, note, user);
          if (ok) {
            setNotes((prev) => ({ ...prev, [itemId]: '' }));
            setBanner(`Request sent for "${title}".`);
            setTab('requests');
          }
        },
      });
      return;
    }

    const ok = createRequest(itemId, note);
    if (ok) {
      setNotes((prev) => ({ ...prev, [itemId]: '' }));
      setBanner(`Request sent for "${title}".`);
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
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text style={styles.pageTitle}>Needs &amp; Available Items</Text>
              <Text style={styles.pageSubtitle}>
                Browse community items, post category requests, or track requests you&apos;ve sent.
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => router.push('/request-item')}
            style={({ pressed }) => [styles.createRequestBtn, pressed && styles.pressed]}>
            <Ionicons name="add-circle-outline" size={19} color={Palette.white} />
            <Text style={styles.createRequestBtnText}>Request Items by Category</Text>
          </Pressable>

          <View style={styles.segmentRow}>
            <Pressable
              onPress={() => setTab('browse')}
              style={[styles.segmentBtn, tab === 'browse' && styles.segmentBtnActive]}>
              <Text
                style={[
                  styles.segmentText,
                  tab === 'browse' && styles.segmentTextActive,
                ]}>
                Available ({items.filter((i) => i.status === 'available').length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('wanted')}
              style={[styles.segmentBtn, tab === 'wanted' && styles.segmentBtnActive]}>
              <Text
                style={[
                  styles.segmentText,
                  tab === 'wanted' && styles.segmentTextActive,
                ]}>
                Wanted ({categoryRequests.length})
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
                          <Text style={styles.requestBtnText}>Request</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : tab === 'wanted' ? (
            <View style={styles.sectionBody}>
              {categoryRequests.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    No category item requests posted yet.
                  </Text>
                  <Pressable
                    onPress={() => router.push('/request-item')}
                    style={styles.primaryPillBtn}>
                    <Text style={styles.primaryPillBtnText}>+ Request Items by Category</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.cardList}>
                  {categoryRequests.map((req) => (
                    <View key={req.id} style={styles.card}>
                      <View style={styles.cardTop}>
                        <Text style={styles.metaText}>{req.requesterName}</Text>
                        <View style={styles.badgeGroup}>
                          <View
                            style={[
                              styles.statusBadge,
                              req.urgency === 'High'
                                ? styles.badgeDeclined
                                : styles.badgePending,
                            ]}>
                            <Text
                              style={[
                                styles.statusText,
                                req.urgency === 'High' && { color: Palette.danger },
                              ]}>
                              {req.urgency}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.statusBadge,
                              req.status === 'open'
                                ? styles.badgeApproved
                                : styles.badgePending,
                            ]}>
                            <Text style={styles.statusText}>{req.status}</Text>
                          </View>
                        </View>
                      </View>

                      <Text style={styles.cardTitle}>{req.title}</Text>

                      <View style={styles.tagWrap}>
                        {req.categories.map((cat) => (
                          <View key={cat} style={styles.mintBadge}>
                            <Text style={styles.mintBadgeText}>{cat}</Text>
                          </View>
                        ))}
                      </View>

                      {req.specificItems.length > 0 ? (
                        <View style={styles.tagWrap}>
                          {req.specificItems.map((sub) => (
                            <View key={sub} style={styles.subItemChip}>
                              <Text style={styles.subItemChipText}>{sub}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      {req.notes ? (
                        <Text style={styles.description}>{req.notes}</Text>
                      ) : null}

                      <Text style={styles.metaText}>
                        Condition: {req.preferredCondition}
                        {req.location ? ` · ${req.location}` : ''}
                      </Text>

                      <View style={styles.wantedActions}>
                        <Pressable
                          onPress={() => toggleCategoryRequestStatus(req.id)}
                          style={({ pressed }) => [
                            styles.outlineSmallBtn,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.outlineSmallBtnText}>
                            {req.status === 'open' ? 'Mark Fulfilled' : 'Reopen'}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => deleteCategoryRequest(req.id)}
                          style={({ pressed }) => [
                            styles.dangerSmallBtn,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.dangerSmallBtnText}>Remove</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View style={styles.sectionBody}>
              {/* Status Filter Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}>
                {(['all', 'pending', 'approved', 'declined', 'cancelled'] as const).map(
                  (statusKey) => {
                    const count =
                      statusKey === 'all'
                        ? requests.length
                        : requests.filter((r) => r.status === statusKey).length;
                    const active = requestFilter === statusKey;
                    return (
                      <Pressable
                        key={statusKey}
                        onPress={() => setRequestFilter(statusKey)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {statusKey.charAt(0).toUpperCase() + statusKey.slice(1)} ({count})
                        </Text>
                      </Pressable>
                    );
                  }
                )}
              </ScrollView>

              {filteredRequests.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    {requestFilter === 'all'
                      ? 'You have not requested any items yet.'
                      : `No ${requestFilter} requests right now.`}
                  </Text>
                  <Pressable onPress={() => setTab('browse')} style={styles.primaryPillBtn}>
                    <Text style={styles.primaryPillBtnText}>Browse Available Items</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.cardList}>
                  {filteredRequests.map((req) => {
                    const linkedItem = items.find((i) => i.id === req.itemId);
                    const isExpanded = expandedRequestId === req.id;
                    const isEditing = editingRequestId === req.id;

                    return (
                      <View key={req.id} style={styles.card}>
                        <Pressable
                          onPress={() =>
                            setExpandedRequestId(isExpanded ? null : req.id)
                          }
                          style={styles.expandHeader}>
                          <View style={styles.expandTitleWrap}>
                            <Text style={styles.cardTitle}>{req.itemTitle}</Text>
                            <Text style={styles.metaText}>
                              Requested by {req.requesterName} &middot;{' '}
                              {new Date(req.createdAt).toLocaleDateString()}
                            </Text>
                          </View>

                          <View style={styles.expandRight}>
                            <View
                              style={[
                                styles.statusBadge,
                                req.status === 'approved'
                                  ? styles.badgeApproved
                                  : req.status === 'declined' || req.status === 'cancelled'
                                    ? styles.badgeDeclined
                                    : styles.badgePending,
                              ]}>
                              <Text
                                style={[
                                  styles.statusText,
                                  (req.status === 'declined' || req.status === 'cancelled') && {
                                    color: Palette.danger,
                                  },
                                ]}>
                                {req.status}
                              </Text>
                            </View>
                            <Ionicons
                              name={isExpanded ? 'chevron-up' : 'chevron-down'}
                              size={18}
                              color={Palette.muted}
                            />
                          </View>
                        </Pressable>

                        {req.message && !isEditing ? (
                          <Text style={styles.quote}>&ldquo;{req.message}&rdquo;</Text>
                        ) : null}

                        {isExpanded ? (
                          <View style={styles.detailPanel}>
                            <Text style={styles.detailHeading}>Request &amp; Item Details</Text>

                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Category:</Text>
                              <Text style={styles.detailValue}>
                                {linkedItem?.category ?? 'N/A'}
                              </Text>
                            </View>
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Condition:</Text>
                              <Text style={styles.detailValue}>
                                {linkedItem?.condition ?? 'N/A'}
                              </Text>
                            </View>
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Publisher:</Text>
                              <Text style={styles.detailValue}>
                                {linkedItem?.publisherName ?? 'Community Member'}
                              </Text>
                            </View>
                            <View style={styles.detailRow}>
                              <Text style={styles.detailLabel}>Submitted:</Text>
                              <Text style={styles.detailValue}>
                                {new Date(req.createdAt).toLocaleString()}
                              </Text>
                            </View>

                            {linkedItem?.description ? (
                              <Text style={styles.description}>{linkedItem.description}</Text>
                            ) : null}

                            {linkedItem?.location ? (
                              <Pressable
                                onPress={() => openInGoogleMaps(linkedItem.location)}
                                style={({ pressed }) => [
                                  styles.mapPill,
                                  pressed && styles.pressed,
                                ]}>
                                <Ionicons
                                  name="location-outline"
                                  size={15}
                                  color={Palette.seaweed}
                                />
                                <Text style={styles.mapPillText} numberOfLines={1}>
                                  {linkedItem.location} (Google Maps)
                                </Text>
                                <Ionicons
                                  name="open-outline"
                                  size={13}
                                  color={Palette.seaweed}
                                />
                              </Pressable>
                            ) : null}

                            {/* Inline Edit Pickup Note */}
                            {isEditing ? (
                              <View style={styles.editNoteBox}>
                                <TextInput
                                  value={editNoteText}
                                  onChangeText={setEditNoteText}
                                  placeholder="Update pickup note or preferred time..."
                                  placeholderTextColor={Palette.muted}
                                  style={styles.noteInput}
                                  multiline
                                />
                                <View style={styles.wantedActions}>
                                  <Pressable
                                    onPress={() => handleSaveEditNote(req.id)}
                                    style={({ pressed }) => [
                                      styles.saveSmallBtn,
                                      pressed && styles.pressed,
                                    ]}>
                                    <Text style={styles.saveSmallBtnText}>Save Note</Text>
                                  </Pressable>
                                  <Pressable
                                    onPress={() => setEditingRequestId(null)}
                                    style={({ pressed }) => [
                                      styles.outlineSmallBtn,
                                      pressed && styles.pressed,
                                    ]}>
                                    <Text style={styles.outlineSmallBtnText}>Discard</Text>
                                  </Pressable>
                                </View>
                              </View>
                            ) : null}

                            {/* Dynamic Actions */}
                            <View style={styles.wantedActions}>
                              {req.status === 'pending' && !isEditing ? (
                                <Pressable
                                  onPress={() => {
                                    setEditingRequestId(req.id);
                                    setEditNoteText(req.message);
                                  }}
                                  style={({ pressed }) => [
                                    styles.outlineSmallBtn,
                                    pressed && styles.pressed,
                                  ]}>
                                  <Text style={styles.outlineSmallBtnText}>Edit Note</Text>
                                </Pressable>
                              ) : null}

                              {req.status === 'pending' ? (
                                <Pressable
                                  onPress={() => handleCancelRequest(req.id, req.itemTitle)}
                                  style={({ pressed }) => [
                                    styles.dangerSmallBtn,
                                    pressed && styles.pressed,
                                  ]}>
                                  <Text style={styles.dangerSmallBtnText}>Cancel Request</Text>
                                </Pressable>
                              ) : null}

                              {req.status === 'cancelled' && linkedItem?.status === 'available' ? (
                                <Pressable
                                  onPress={() => handleRequest(req.itemId, req.itemTitle)}
                                  style={({ pressed }) => [
                                    styles.saveSmallBtn,
                                    pressed && styles.pressed,
                                  ]}>
                                  <Text style={styles.saveSmallBtnText}>Request Again</Text>
                                </Pressable>
                              ) : null}

                              {req.status === 'cancelled' || req.status === 'declined' ? (
                                <Pressable
                                  onPress={() => handleDeleteRequest(req.id, req.itemTitle)}
                                  style={({ pressed }) => [
                                    styles.outlineSmallBtn,
                                    pressed && styles.pressed,
                                  ]}>
                                  <Text style={styles.outlineSmallBtnText}>Remove</Text>
                                </Pressable>
                              ) : null}
                            </View>
                          </View>
                        ) : (
                          <Pressable
                            onPress={() => setExpandedRequestId(req.id)}
                            style={styles.tapHintRow}>
                            <Text style={styles.tapHintText}>
                              Tap to view details, edit note, or cancel
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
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
  requestForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleCopy: {
    flex: 1,
    gap: 6,
  },
  createRequestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.seaweed,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  createRequestBtnText: {
    color: Palette.white,
    fontSize: 15,
    fontWeight: '700',
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  subItemChip: {
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  subItemChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.ink,
  },
  wantedActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  outlineSmallBtn: {
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surfaceTint,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  outlineSmallBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.ink,
  },
  dangerSmallBtn: {
    backgroundColor: Palette.dangerBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  dangerSmallBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.danger,
  },
  saveSmallBtn: {
    backgroundColor: Palette.seaweed,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  saveSmallBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.white,
  },
  expandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  expandTitleWrap: {
    flex: 1,
    gap: 2,
  },
  expandRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailPanel: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    gap: 6,
  },
  detailHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.seaweed,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  detailValue: {
    fontSize: 13,
    color: Palette.ink,
    flexShrink: 1,
    textAlign: 'right',
  },
  editNoteBox: {
    marginTop: 6,
    gap: 8,
  },
  tapHintRow: {
    marginTop: 2,
  },
  tapHintText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.seaweed,
  },
});
