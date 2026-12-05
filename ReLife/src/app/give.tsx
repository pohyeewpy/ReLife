import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  ActivityIndicator,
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
import {
  ItemCategory,
  ItemCondition,
  ItemIntent,
  useReLifeStore,
} from '@/context/relife-store';
import {
  analyseItemPhoto,
  extractBase64FromUri,
} from '@/services/gemini-analyser';
import { openInGoogleMaps } from '@/utils/maps';

const INTENTS: ItemIntent[] = [
  'Reuse',
  'Repair',
  'Donate',
  'Recycle',
  'Give to the needy',
];

const CATEGORIES: ItemCategory[] = [
  'Furniture',
  'Electronics',
  'Clothing',
  'Books',
  'Sports & Outdoors',
  'Other',
];

const CONDITIONS: ItemCondition[] = ['Like New', 'Good', 'Fair'];

export default function GiveScreen() {
  const {
    currentUser,
    items,
    requests,
    selectedIntent,
    setSelectedIntent,
    openAuthModal,
    addItem,
    deleteItem,
    updateRequestStatus,
  } = useReLifeStore();

  const [tab, setTab] = useState<'publish' | 'manage'>('publish');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMimeType, setPhotoMimeType] = useState<string>('image/jpeg');
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [analysisReason, setAnalysisReason] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Furniture');
  const [condition, setCondition] = useState<ItemCondition>('Good');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const runGeminiAnalysis = async (base64: string, mimeType: string) => {
    setIsAnalysing(true);
    setError(null);
    setAnalysisReason(null);

    try {
      const result = await analyseItemPhoto({ base64, mimeType });
      setTitle(result.title);
      setCategory(result.category);
      setCondition(result.condition);
      setSelectedIntent(result.intent);
      setDescription(result.description);
      setAnalysisReason(result.reason);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not analyse the photo right now.';
      setError(`Analysis failed: ${message}`);
    } finally {
      setIsAnalysing(false);
    }
  };

  const processSelectedAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    const mime = asset.mimeType || 'image/jpeg';
    setPhotoUri(asset.uri);
    setPhotoMimeType(mime);

    const b64 = asset.base64 || (await extractBase64FromUri(asset.uri));
    if (!b64) {
      setError('Photo loaded, but could not read image data for analysis.');
      return;
    }

    setPhotoBase64(b64);
    await runGeminiAnalysis(b64, mime);
  };

  const handleSnapPhoto = async () => {
    setError(null);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setError('Camera permission is needed to snap an item, or choose from your library.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.65,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        await processSelectedAsset(result.assets[0]);
      }
    } catch {
      setError('Camera is unavailable on this device. Try Choose Photo instead.');
    }
  };

  const handlePickPhoto = async () => {
    setError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError('Photo library permission is needed to pick an image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.65,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        await processSelectedAsset(result.assets[0]);
      }
    } catch {
      setError('Could not open photo library. Please try again.');
    }
  };

  const handleReanalyse = async () => {
    if (!photoBase64) {
      setError('Snap or choose a photo first so Gemini can analyse it.');
      return;
    }
    await runGeminiAnalysis(photoBase64, photoMimeType);
  };

  const handlePublish = () => {
    if (!title.trim()) {
      setError('Please enter an item title (or snap/choose a photo to analyse).');
      return;
    }

    const created = addItem({
      title,
      category,
      condition,
      intent: selectedIntent,
      location,
      description,
      photoUri: photoUri ?? undefined,
    });

    setPhotoUri(null);
    setPhotoBase64(null);
    setAnalysisReason(null);
    setTitle('');
    setLocation('');
    setDescription('');
    setError(null);
    setBanner(`Published "${created.title}" (${created.intent}).`);
    setTab('manage');
  };

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <RelifeHeader />
        <View style={styles.gateContainer}>
          <View style={styles.gateCard}>
            <View style={styles.gateIconWrap}>
              <Ionicons name="camera-outline" size={30} color={Palette.seaweed} />
            </View>
            <Text style={styles.pageTitle}>Sign in to give an item</Text>
            <Text style={styles.gateText}>
              Create an account or log in first so we can link your snapped item and let
              requesters reach you.
            </Text>
            <Pressable
              onPress={() =>
                openAuthModal({
                  defaultAccountType: 'user',
                  reason: 'Sign up or log in as an Individual to snap & give an item.',
                })
              }
              style={({ pressed }) => [styles.submitBtn, pressed && styles.pressed]}>
              <Text style={styles.submitBtnText}>Sign up / Log in</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <RelifeHeader />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <Text style={styles.pageTitle}>Snap &amp; Analyse Item</Text>
          <Text style={styles.pageSubtitle}>
            Signed in as {currentUser.name}. Snap a photo and ReLife will suggest the best
            second-life path.
          </Text>

          <View style={styles.segmentRow}>
            <Pressable
              onPress={() => setTab('publish')}
              style={[styles.segmentBtn, tab === 'publish' && styles.segmentBtnActive]}>
              <Text
                style={[
                  styles.segmentText,
                  tab === 'publish' && styles.segmentTextActive,
                ]}>
                Snap &amp; Give
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('manage')}
              style={[styles.segmentBtn, tab === 'manage' && styles.segmentBtnActive]}>
              <Text
                style={[
                  styles.segmentText,
                  tab === 'manage' && styles.segmentTextActive,
                ]}>
                Dashboard ({items.length})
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

          {tab === 'publish' ? (
            <View style={styles.publishStack}>
              <View style={styles.snapCard}>
                {photoUri ? (
                  <View style={styles.previewWrap}>
                    <Image source={{ uri: photoUri }} style={styles.previewImage} contentFit="cover" />
                    <Pressable
                      onPress={() => {
                        setPhotoUri(null);
                        setPhotoBase64(null);
                        setAnalysisReason(null);
                      }}
                      style={styles.clearPhotoBtn}>
                      <Ionicons name="close" size={16} color={Palette.white} />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.snapDropzone}>
                    <View style={styles.snapIconCircle}>
                      <Ionicons name="camera-outline" size={28} color={Palette.seaweed} />
                    </View>
                    <Text style={styles.snapTitle}>Photograph your item</Text>
                    <Text style={styles.snapSubtitle}>
                      We&apos;ll analyse it and pre-fill whether to reuse, repair, donate, or
                      recycle.
                    </Text>
                  </View>
                )}

                <View style={styles.snapActions}>
                  <Pressable
                    onPress={handleSnapPhoto}
                    style={({ pressed }) => [styles.snapBtnPrimary, pressed && styles.pressed]}>
                    <Ionicons name="camera" size={16} color={Palette.white} />
                    <Text style={styles.snapBtnPrimaryText}>Snap Photo</Text>
                  </Pressable>

                  <Pressable
                    onPress={handlePickPhoto}
                    style={({ pressed }) => [styles.snapBtnSecondary, pressed && styles.pressed]}>
                    <Ionicons name="images-outline" size={16} color={Palette.ink} />
                    <Text style={styles.snapBtnSecondaryText}>Choose Photo</Text>
                  </Pressable>
                </View>

                {photoUri ? (
                  <Pressable
                    onPress={handleReanalyse}
                    disabled={isAnalysing}
                    style={({ pressed }) => [styles.sampleLinkBtn, pressed && styles.pressed]}>
                    <Ionicons name="sparkles-outline" size={14} color={Palette.seaweed} />
                    <Text style={styles.sampleLinkText}>
                      {isAnalysing ? 'Analysing with Gemini...' : 'Re-analyse photo with Gemini'}
                    </Text>
                  </Pressable>
                ) : null}

                {isAnalysing ? (
                  <View style={styles.analysingBox}>
                    <ActivityIndicator size="small" color={Palette.seaweed} />
                    <Text style={styles.analysingText}>
                      Gemini is analysing your photo &amp; suggesting the best second-life path...
                    </Text>
                  </View>
                ) : null}

                {analysisReason ? (
                  <View style={styles.suggestionBox}>
                    <Ionicons name="sparkles" size={16} color={Palette.seaweed} />
                    <View style={styles.suggestionTextWrap}>
                      <Text style={styles.suggestionTitle}>
                        Suggested: {selectedIntent} &middot; {condition}
                      </Text>
                      <Text style={styles.suggestionReason}>{analysisReason}</Text>
                    </View>
                  </View>
                ) : null}
              </View>

              <View style={styles.formCard}>
                {error ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                <View style={styles.field}>
                  <Text style={styles.label}>Item Title *</Text>
                  <TextInput
                    value={title}
                    onChangeText={(v) => {
                      setTitle(v);
                      if (error) setError(null);
                    }}
                    placeholder="e.g., Wooden Study Desk"
                    placeholderTextColor={Palette.muted}
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Second-Life Path</Text>
                  <View style={styles.wrapRow}>
                    {INTENTS.map((item) => {
                      const active = selectedIntent === item;
                      return (
                        <Pressable
                          key={item}
                          onPress={() => setSelectedIntent(item)}
                          style={[styles.chip, active && styles.chipSeaweedActive]}>
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextWhite,
                            ]}>
                            {item}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Category</Text>
                  <View style={styles.wrapRow}>
                    {CATEGORIES.map((cat) => {
                      const active = category === cat;
                      return (
                        <Pressable
                          key={cat}
                          onPress={() => setCategory(cat)}
                          style={[styles.chip, active && styles.chipTealActive]}>
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextWhite,
                            ]}>
                            {cat}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Condition</Text>
                  <View style={styles.wrapRow}>
                    {CONDITIONS.map((cond) => {
                      const active = condition === cond;
                      return (
                        <Pressable
                          key={cond}
                          onPress={() => setCondition(cond)}
                          style={[styles.chip, active && styles.chipMintActive]}>
                          <Text
                            style={[
                              styles.chipText,
                              active && { color: Palette.ink },
                            ]}>
                            {cond}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.field}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>Pickup Location</Text>
                    <Pressable
                      onPress={() => openInGoogleMaps(location)}
                      style={({ pressed }) => [styles.mapLinkBtn, pressed && styles.pressed]}>
                      <Ionicons name="location-outline" size={14} color={Palette.seaweed} />
                      <Text style={styles.mapLinkText}>
                        {location.trim() ? 'Preview in Google Maps' : 'Open Google Maps'}
                      </Text>
                    </Pressable>
                  </View>
                  <TextInput
                    value={location}
                    onChangeText={setLocation}
                    placeholder="Address, landmark, or Google Maps link..."
                    placeholderTextColor={Palette.muted}
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Description</Text>
                  <TextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Describe the item, dimensions, pickup notes..."
                    placeholderTextColor={Palette.muted}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    style={[styles.input, styles.textArea]}
                  />
                </View>

                <Pressable
                  onPress={handlePublish}
                  style={({ pressed }) => [styles.submitBtn, pressed && styles.pressed]}>
                  <Ionicons name="checkmark-circle-outline" size={18} color={Palette.white} />
                  <Text style={styles.submitBtnText}>Publish Item</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.manageSection}>
              <Text style={styles.sectionHeading}>
                Published Items ({items.length})
              </Text>

              {items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>No items published yet.</Text>
                </View>
              ) : (
                <View style={styles.cardList}>
                  {items.map((item) => (
                    <View key={item.id} style={styles.card}>
                      {item.photoUri ? (
                        <Image
                          source={{ uri: item.photoUri }}
                          style={styles.cardThumb}
                          contentFit="cover"
                        />
                      ) : null}
                      <View style={styles.cardTop}>
                        <View
                          style={[
                            styles.badge,
                            item.status === 'available'
                              ? styles.badgeMint
                              : styles.badgeGray,
                          ]}>
                          <Text style={styles.badgeText}>{item.status}</Text>
                        </View>
                        <Text style={styles.metaText}>
                          {item.intent} &middot; {item.category}
                        </Text>
                      </View>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.description}>
                        {item.description || 'No description provided.'}
                      </Text>
                      <View style={styles.cardBottom}>
                        <View style={styles.locationMetaWrap}>
                          <Text style={styles.metaText}>{item.condition}</Text>
                          {item.location ? (
                            <Pressable
                              onPress={() => openInGoogleMaps(item.location)}
                              style={({ pressed }) => [
                                styles.mapInlineBtn,
                                pressed && styles.pressed,
                              ]}>
                              <Ionicons
                                name="location-outline"
                                size={14}
                                color={Palette.seaweed}
                              />
                              <Text style={styles.mapInlineText} numberOfLines={1}>
                                {item.location}
                              </Text>
                            </Pressable>
                          ) : (
                            <Text style={styles.metaText}>&middot; N/A</Text>
                          )}
                        </View>
                        <Pressable
                          onPress={() => deleteItem(item.id)}
                          style={({ pressed }) => [
                            styles.removeBtn,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.removeBtnText}>Remove</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <Text style={[styles.sectionHeading, { marginTop: 10 }]}>
                Incoming Requests ({requests.length})
              </Text>

              {requests.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    No requests received yet. Request an item in the Needs tab to test.
                  </Text>
                </View>
              ) : (
                <View style={styles.cardList}>
                  {requests.map((req) => (
                    <View key={req.id} style={styles.card}>
                      <View style={styles.cardTop}>
                        <Text style={styles.cardTitle}>{req.itemTitle}</Text>
                        <View
                          style={[
                            styles.badge,
                            req.status === 'approved'
                              ? styles.badgeMint
                              : req.status === 'declined'
                                ? styles.badgeDeclined
                                : styles.badgeTeal,
                          ]}>
                          <Text
                            style={[
                              styles.badgeText,
                              req.status === 'declined' && { color: Palette.danger },
                            ]}>
                            {req.status}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.metaText}>
                        Requested by {req.requesterName}
                      </Text>
                      {req.message ? (
                        <Text style={styles.quote}>&ldquo;{req.message}&rdquo;</Text>
                      ) : null}
                      {req.status === 'pending' ? (
                        <View style={styles.actionRow}>
                          <Pressable
                            onPress={() => updateRequestStatus(req.id, 'approved')}
                            style={({ pressed }) => [
                              styles.approveBtn,
                              pressed && styles.pressed,
                            ]}>
                            <Text style={styles.approveBtnText}>Approve</Text>
                          </Pressable>
                          <Pressable
                            onPress={() => updateRequestStatus(req.id, 'declined')}
                            style={({ pressed }) => [
                              styles.declineBtn,
                              pressed && styles.pressed,
                            ]}>
                            <Text style={styles.declineBtnText}>Decline</Text>
                          </Pressable>
                        </View>
                      ) : null}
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
  gateContainer: {
    flex: 1,
    backgroundColor: Palette.surfaceTint,
    padding: 20,
    justifyContent: 'center',
  },
  gateCard: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 18,
    padding: 24,
    gap: 14,
    alignItems: 'center',
  },
  gateIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateText: {
    fontSize: 15,
    lineHeight: 22,
    color: Palette.muted,
    textAlign: 'center',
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
  publishStack: {
    gap: 14,
  },
  snapCard: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  snapDropzone: {
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Palette.mintLeaf,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  snapIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.ink,
  },
  snapSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.muted,
    textAlign: 'center',
    maxWidth: 320,
  },
  previewWrap: {
    position: 'relative',
    borderRadius: 14,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 190,
    borderRadius: 14,
  },
  clearPhotoBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(11, 46, 39, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapActions: {
    flexDirection: 'row',
    gap: 10,
  },
  snapBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Palette.seaweed,
    paddingVertical: 11,
    borderRadius: 999,
  },
  snapBtnPrimaryText: {
    color: Palette.white,
    fontSize: 14,
    fontWeight: '600',
  },
  snapBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Palette.mintLeaf,
    paddingVertical: 11,
    borderRadius: 999,
  },
  snapBtnSecondaryText: {
    color: Palette.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  sampleLinkBtn: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  sampleLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  analysingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.surfaceTint,
    borderRadius: 10,
    padding: 12,
  },
  analysingText: {
    fontSize: 13,
    fontWeight: '500',
    color: Palette.ink,
  },
  suggestionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(89, 201, 165, 0.2)',
    borderWidth: 1,
    borderColor: Palette.mintLeaf,
    borderRadius: 12,
    padding: 12,
  },
  suggestionTextWrap: {
    flex: 1,
    gap: 2,
  },
  suggestionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.ink,
  },
  suggestionReason: {
    fontSize: 13,
    lineHeight: 18,
    color: Palette.muted,
  },
  formCard: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 16,
    padding: 18,
    gap: 16,
  },
  errorBox: {
    backgroundColor: Palette.dangerBg,
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    color: Palette.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  field: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mapLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  mapLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  locationMetaWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginRight: 8,
  },
  mapInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 1,
  },
  mapInlineText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.seaweed,
    textDecorationLine: 'underline',
    flexShrink: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.ink,
  },
  input: {
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: Palette.ink,
  },
  textArea: {
    minHeight: 96,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipSeaweedActive: {
    backgroundColor: Palette.seaweed,
    borderColor: Palette.seaweed,
  },
  chipTealActive: {
    backgroundColor: Palette.lightSeaGreen,
    borderColor: Palette.lightSeaGreen,
  },
  chipMintActive: {
    backgroundColor: Palette.mintLeaf,
    borderColor: Palette.mintLeaf,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  chipTextWhite: {
    color: Palette.white,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.seaweed,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 999,
    marginTop: 4,
    alignSelf: 'stretch',
  },
  submitBtnText: {
    color: Palette.white,
    fontSize: 15,
    fontWeight: '600',
  },
  manageSection: {
    gap: 12,
  },
  sectionHeading: {
    fontFamily: Fonts.serif,
    fontSize: 20,
    fontWeight: '700',
    color: Palette.ink,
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
    height: 140,
    borderRadius: 10,
    marginBottom: 6,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeMint: {
    backgroundColor: Palette.mintLeaf,
  },
  badgeTeal: {
    backgroundColor: 'rgba(0, 188, 175, 0.18)',
  },
  badgeGray: {
    backgroundColor: '#ECEFF1',
  },
  badgeDeclined: {
    backgroundColor: Palette.dangerBg,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.ink,
    textTransform: 'capitalize',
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
  quote: {
    fontSize: 14,
    fontStyle: 'italic',
    color: Palette.ink,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  removeBtn: {
    backgroundColor: Palette.dangerBg,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  removeBtnText: {
    color: Palette.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  approveBtn: {
    backgroundColor: Palette.seaweed,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  approveBtnText: {
    color: Palette.white,
    fontSize: 13,
    fontWeight: '600',
  },
  declineBtn: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  declineBtnText: {
    color: Palette.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Palette.mintLeaf,
    borderRadius: 14,
    padding: 22,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: Palette.muted,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
