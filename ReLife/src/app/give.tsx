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
  ALL_INTENTS,
  analyseItemPhoto,
  extractBase64FromUri,
  ItemAnalysisResult,
  PathSuitability,
} from '@/services/gemini-analyser';
import { openInGoogleMaps } from '@/utils/maps';

type GiveStep = 'snap' | 'report' | 'form';

const CATEGORIES: ItemCategory[] = [
  'Furniture',
  'Electronics',
  'Clothing',
  'Books',
  'Sports & Outdoors',
  'Other',
];

const CONDITIONS: ItemCondition[] = ['Like New', 'Good', 'Fair'];

function getSuitabilityStyle(suitability: PathSuitability) {
  switch (suitability) {
    case 'Best Match':
      return { bg: Palette.seaweed, text: Palette.white };
    case 'Good Option':
      return { bg: Palette.mintLeaf, text: Palette.ink };
    case 'Possible':
      return { bg: 'rgba(0, 188, 175, 0.16)', text: '#006B64' };
    default:
      return { bg: '#ECEFF1', text: '#4F5B62' };
  }
}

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
  const [step, setStep] = useState<GiveStep>('snap');

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMimeType, setPhotoMimeType] = useState<string>('image/jpeg');
  const [isAnalysing, setIsAnalysing] = useState(false);

  const [analysisReport, setAnalysisReport] = useState<ItemAnalysisResult | null>(null);
  const [activeReportTab, setActiveReportTab] = useState<ItemIntent>('Reuse');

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

    try {
      const result = await analyseItemPhoto({ base64, mimeType });
      setAnalysisReport(result);
      setActiveReportTab(result.recommendedIntent);
      setTitle(result.title);
      setCategory(result.category);
      setCondition(result.condition);
      setSelectedIntent(result.recommendedIntent);
      setDescription(result.description);
      setStep('report');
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

  const handleChoosePathAndContinue = () => {
    setSelectedIntent(activeReportTab);
    setStep('form');
  };

  const handleResetFlow = () => {
    setPhotoUri(null);
    setPhotoBase64(null);
    setAnalysisReport(null);
    setError(null);
    setStep('snap');
  };

  const handlePublish = () => {
    if (!title.trim()) {
      setError('Please enter an item title.');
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
    setAnalysisReport(null);
    setTitle('');
    setLocation('');
    setDescription('');
    setError(null);
    setStep('snap');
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
              Create an account or log in first so we can analyse your item and let
              organisations or neighbours reach you.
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

  const activeReport = analysisReport ? analysisReport.reports[activeReportTab] : null;
  const activeSuitabilityStyle = activeReport
    ? getSuitabilityStyle(activeReport.suitability)
    : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <RelifeHeader />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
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
              {/* 3-Step Progress Indicator */}
              <View style={styles.stepperRow}>
                {[
                  { key: 'snap' as const, num: '1', label: 'Snap' },
                  { key: 'report' as const, num: '2', label: 'Report' },
                  { key: 'form' as const, num: '3', label: 'Publish' },
                ].map((s, idx) => {
                  const isCurrent = step === s.key;
                  const isDone =
                    (s.key === 'snap' && step !== 'snap') ||
                    (s.key === 'report' && step === 'form');
                  const canJump =
                    s.key === 'snap' ||
                    (s.key === 'report' && Boolean(analysisReport)) ||
                    s.key === 'form';

                  return (
                    <Pressable
                      key={s.key}
                      disabled={!canJump}
                      onPress={() => {
                        if (canJump) setStep(s.key);
                      }}
                      style={styles.stepItem}>
                      <View
                        style={[
                          styles.stepCircle,
                          isCurrent && styles.stepCircleActive,
                          isDone && styles.stepCircleDone,
                        ]}>
                        {isDone ? (
                          <Ionicons name="checkmark" size={13} color={Palette.white} />
                        ) : (
                          <Text
                            style={[
                              styles.stepNum,
                              (isCurrent || isDone) && styles.stepNumActive,
                            ]}>
                            {s.num}
                          </Text>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.stepLabel,
                          (isCurrent || isDone) && styles.stepLabelActive,
                        ]}>
                        {s.label}
                      </Text>
                      {idx < 2 ? <View style={styles.stepLine} /> : null}
                    </Pressable>
                  );
                })}
              </View>

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* STEP 1: SNAP PHOTO */}
              {step === 'snap' ? (
                <View style={styles.snapCard}>
                  <Text style={styles.pageTitle}>Snap your item</Text>
                  <Text style={styles.stepSubtitle}>
                    Take or upload a photo. Gemini will generate a full report across Reuse,
                    Repair, Donate, Recycle, and Give to the needy.
                  </Text>

                  {photoUri ? (
                    <View style={styles.previewWrap}>
                      <Image
                        source={{ uri: photoUri }}
                        style={styles.previewImage}
                        contentFit="cover"
                      />
                      <Pressable
                        onPress={handleResetFlow}
                        style={styles.clearPhotoBtn}>
                        <Ionicons name="close" size={16} color={Palette.white} />
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.snapDropzone}>
                      <View style={styles.snapIconCircle}>
                        <Ionicons name="camera-outline" size={32} color={Palette.seaweed} />
                      </View>
                      <Text style={styles.snapTitle}>Ready when you are</Text>
                      <Text style={styles.snapSubtitle}>
                        Good lighting helps Gemini detect condition and recommend the best
                        second-life path.
                      </Text>
                    </View>
                  )}

                  {isAnalysing ? (
                    <View style={styles.analysingCard}>
                      <ActivityIndicator size="large" color={Palette.seaweed} />
                      <Text style={styles.analysingTitle}>
                        Generating second-life report...
                      </Text>
                      <Text style={styles.analysingSub}>
                        Evaluating Reuse, Repair, Donate, Recycle &amp; Give to the needy
                      </Text>
                    </View>
                  ) : (
                    <>
                      <View style={styles.snapActions}>
                        <Pressable
                          onPress={handleSnapPhoto}
                          style={({ pressed }) => [
                            styles.snapBtnPrimary,
                            pressed && styles.pressed,
                          ]}>
                          <Ionicons name="camera" size={18} color={Palette.white} />
                          <Text style={styles.snapBtnPrimaryText}>Snap Photo</Text>
                        </Pressable>

                        <Pressable
                          onPress={handlePickPhoto}
                          style={({ pressed }) => [
                            styles.snapBtnSecondary,
                            pressed && styles.pressed,
                          ]}>
                          <Ionicons name="images-outline" size={18} color={Palette.ink} />
                          <Text style={styles.snapBtnSecondaryText}>Choose Photo</Text>
                        </Pressable>
                      </View>

                      {photoBase64 ? (
                        <Pressable
                          onPress={handleReanalyse}
                          style={({ pressed }) => [
                            styles.secondaryOutlineBtn,
                            pressed && styles.pressed,
                          ]}>
                          <Ionicons name="sparkles-outline" size={16} color={Palette.seaweed} />
                          <Text style={styles.secondaryOutlineBtnText}>
                            Generate Report with Gemini
                          </Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => setStep('form')}
                        style={({ pressed }) => [
                          styles.skipLinkBtn,
                          pressed && styles.pressed,
                        ]}>
                        <Text style={styles.skipLinkText}>
                          Skip analysis &amp; fill listing manually &rarr;
                        </Text>
                      </Pressable>
                    </>
                  )}
                </View>
              ) : null}

              {/* STEP 2: EXPLORE MULTI-TAB GEMINI REPORT */}
              {step === 'report' && analysisReport && activeReport && activeSuitabilityStyle ? (
                <View style={styles.reportStack}>
                  <View style={styles.reportHeroCard}>
                    <View style={styles.reportHeroRow}>
                      {photoUri ? (
                        <Image
                          source={{ uri: photoUri }}
                          style={styles.reportThumb}
                          contentFit="cover"
                        />
                      ) : null}
                      <View style={styles.reportHeroInfo}>
                        <View style={styles.recommendedPill}>
                          <Ionicons name="sparkles" size={12} color={Palette.white} />
                          <Text style={styles.recommendedPillText}>
                            Top pick: {analysisReport.recommendedIntent}
                          </Text>
                        </View>
                        <Text style={styles.reportItemTitle}>{analysisReport.title}</Text>
                        <Text style={styles.metaText}>
                          {analysisReport.category} &middot; {analysisReport.condition}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.reportHeroActions}>
                      <Pressable
                        onPress={handleResetFlow}
                        style={({ pressed }) => [
                          styles.miniGhostBtn,
                          pressed && styles.pressed,
                        ]}>
                        <Ionicons name="camera-outline" size={14} color={Palette.muted} />
                        <Text style={styles.miniGhostText}>Snap another</Text>
                      </Pressable>

                      <Pressable
                        onPress={handleReanalyse}
                        disabled={isAnalysing}
                        style={({ pressed }) => [
                          styles.miniGhostBtn,
                          pressed && styles.pressed,
                        ]}>
                        <Ionicons name="refresh-outline" size={14} color={Palette.seaweed} />
                        <Text style={[styles.miniGhostText, { color: Palette.seaweed }]}>
                          {isAnalysing ? 'Analysing...' : 'Re-analyse'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.reportTabsSection}>
                    <Text style={styles.exploreHeading}>
                      Explore second-life options
                    </Text>
                    <Text style={styles.exploreSub}>
                      Tap each tab to compare advice, then choose your preferred path.
                    </Text>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.reportTabsRow}>
                      {ALL_INTENTS.map((intent) => {
                        const isActive = activeReportTab === intent;
                        const isBest = analysisReport.recommendedIntent === intent;
                        return (
                          <Pressable
                            key={intent}
                            onPress={() => setActiveReportTab(intent)}
                            style={({ pressed }) => [
                              styles.reportTabPill,
                              isActive && styles.reportTabPillActive,
                              pressed && styles.pressed,
                            ]}>
                            {isBest ? (
                              <Ionicons
                                name="sparkles"
                                size={13}
                                color={isActive ? Palette.white : Palette.seaweed}
                              />
                            ) : null}
                            <Text
                              style={[
                                styles.reportTabText,
                                isActive && styles.reportTabTextActive,
                              ]}>
                              {intent}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>

                  <View style={styles.reportDetailCard}>
                    <View style={styles.reportDetailHeader}>
                      <Text style={styles.reportDetailTitle}>{activeReport.intent}</Text>
                      <View
                        style={[
                          styles.suitabilityBadge,
                          { backgroundColor: activeSuitabilityStyle.bg },
                        ]}>
                        <Text
                          style={[
                            styles.suitabilityText,
                            { color: activeSuitabilityStyle.text },
                          ]}>
                          {activeReport.suitability}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.reportSummary}>{activeReport.summary}</Text>

                    <View style={styles.stepsBlock}>
                      <Text style={styles.stepsHeading}>Suggested steps</Text>
                      {activeReport.steps.map((tip, i) => (
                        <View key={`${activeReport.intent}-${i}`} style={styles.tipRow}>
                          <View style={styles.tipBullet}>
                            <Text style={styles.tipBulletText}>{i + 1}</Text>
                          </View>
                          <Text style={styles.tipText}>{tip}</Text>
                        </View>
                      ))}
                    </View>

                    <View style={styles.impactBox}>
                      <Ionicons name="leaf-outline" size={16} color={Palette.seaweed} />
                      <Text style={styles.impactText}>{activeReport.impact}</Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={handleChoosePathAndContinue}
                    style={({ pressed }) => [styles.submitBtn, pressed && styles.pressed]}>
                    <Text style={styles.submitBtnText}>
                      Choose &ldquo;{activeReportTab}&rdquo; &amp; Continue &rarr;
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {/* STEP 3: FINAL LISTING PAGE */}
              {step === 'form' ? (
                <View style={styles.formCard}>
                  <View style={styles.formTopBar}>
                    <Pressable
                      onPress={() => setStep(analysisReport ? 'report' : 'snap')}
                      style={({ pressed }) => [
                        styles.backLinkBtn,
                        pressed && styles.pressed,
                      ]}>
                      <Ionicons name="arrow-back" size={16} color={Palette.seaweed} />
                      <Text style={styles.backLinkText}>
                        {analysisReport ? 'Back to Report' : 'Back to Snap'}
                      </Text>
                    </Pressable>

                    <View style={styles.chosenPathPill}>
                      <Text style={styles.chosenPathText}>{selectedIntent}</Text>
                    </View>
                  </View>

                  <Text style={styles.formHeading}>Finalize &amp; Publish</Text>

                  {photoUri ? (
                    <Image
                      source={{ uri: photoUri }}
                      style={styles.formPreviewImage}
                      contentFit="cover"
                    />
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
                      {ALL_INTENTS.map((item) => {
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
                        style={({ pressed }) => [
                          styles.mapLinkBtn,
                          pressed && styles.pressed,
                        ]}>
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
              ) : null}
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
    paddingBottom: 40,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: 14,
  },
  pageTitle: {
    fontFamily: Fonts.serif,
    fontSize: 26,
    fontWeight: '700',
    color: Palette.ink,
  },
  stepSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.muted,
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
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1.5,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: Palette.seaweed,
    borderColor: Palette.seaweed,
  },
  stepCircleDone: {
    backgroundColor: Palette.lightSeaGreen,
    borderColor: Palette.lightSeaGreen,
  },
  stepNum: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.muted,
  },
  stepNumActive: {
    color: Palette.white,
  },
  stepLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  stepLabelActive: {
    color: Palette.ink,
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: Palette.border,
    marginHorizontal: 6,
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
    borderRadius: 18,
    padding: 20,
    gap: 14,
  },
  snapDropzone: {
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Palette.mintLeaf,
    borderRadius: 16,
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 10,
  },
  snapIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.ink,
  },
  snapSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.muted,
    textAlign: 'center',
    maxWidth: 300,
  },
  previewWrap: {
    position: 'relative',
    borderRadius: 14,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 220,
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
  analysingCard: {
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.mintLeaf,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  analysingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.ink,
  },
  analysingSub: {
    fontSize: 13,
    color: Palette.muted,
    textAlign: 'center',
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
    gap: 7,
    backgroundColor: Palette.seaweed,
    paddingVertical: 13,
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
    gap: 7,
    backgroundColor: Palette.mintLeaf,
    paddingVertical: 13,
    borderRadius: 999,
  },
  snapBtnSecondaryText: {
    color: Palette.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: Palette.seaweed,
    borderRadius: 999,
    paddingVertical: 11,
  },
  secondaryOutlineBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  skipLinkBtn: {
    alignSelf: 'center',
    paddingVertical: 4,
  },
  skipLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  reportStack: {
    gap: 14,
  },
  reportHeroCard: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  reportHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  reportThumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: Palette.surfaceTint,
  },
  reportHeroInfo: {
    flex: 1,
    gap: 4,
  },
  recommendedPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.seaweed,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  recommendedPillText: {
    color: Palette.white,
    fontSize: 11,
    fontWeight: '700',
  },
  reportItemTitle: {
    fontFamily: Fonts.serif,
    fontSize: 20,
    fontWeight: '700',
    color: Palette.ink,
  },
  reportHeroActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Palette.surfaceTint,
    paddingTop: 10,
  },
  miniGhostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  miniGhostText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  reportTabsSection: {
    gap: 6,
  },
  exploreHeading: {
    fontFamily: Fonts.serif,
    fontSize: 20,
    fontWeight: '700',
    color: Palette.ink,
  },
  exploreSub: {
    fontSize: 13,
    color: Palette.muted,
    marginBottom: 4,
  },
  reportTabsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  reportTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: Palette.white,
    borderWidth: 1.5,
    borderColor: Palette.border,
  },
  reportTabPillActive: {
    backgroundColor: Palette.seaweed,
    borderColor: Palette.seaweed,
  },
  reportTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.ink,
  },
  reportTabTextActive: {
    color: Palette.white,
  },
  reportDetailCard: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 16,
    padding: 18,
    gap: 14,
  },
  reportDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reportDetailTitle: {
    fontFamily: Fonts.serif,
    fontSize: 22,
    fontWeight: '700',
    color: Palette.ink,
  },
  suitabilityBadge: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  suitabilityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reportSummary: {
    fontSize: 15,
    lineHeight: 22,
    color: Palette.ink,
  },
  stepsBlock: {
    gap: 8,
  },
  stepsHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  tipBullet: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(89, 201, 165, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tipBulletText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.ink,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Palette.ink,
  },
  impactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.mintLeaf,
    borderRadius: 12,
    padding: 12,
  },
  impactText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: Palette.ink,
  },
  formCard: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 16,
    padding: 18,
    gap: 16,
  },
  formTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  chosenPathPill: {
    backgroundColor: Palette.mintLeaf,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chosenPathText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.ink,
  },
  formHeading: {
    fontFamily: Fonts.serif,
    fontSize: 22,
    fontWeight: '700',
    color: Palette.ink,
    marginTop: -4,
  },
  formPreviewImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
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
