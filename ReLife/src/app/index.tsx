import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RelifeHeader } from '@/components/relife-header';
import { Fonts, MaxContentWidth, Palette } from '@/constants/theme';
import { ItemIntent, useReLifeStore } from '@/context/relife-store';
import { openInGoogleMaps } from '@/utils/maps';

const INTENT_PILLS: {
  label: ItemIntent;
  bg: string;
  text: string;
  border?: string;
}[] = [
  { label: 'Reuse', bg: Palette.seaweed, text: Palette.white },
  { label: 'Repair', bg: Palette.lightSeaGreen, text: Palette.white },
  { label: 'Donate', bg: Palette.mintLeaf, text: Palette.ink },
  { label: 'Recycle', bg: Palette.white, text: '#0F6B58', border: Palette.seaweed },
];

export default function HomeScreen() {
  const router = useRouter();
  const { currentUser, items, requests, setSelectedIntent, openAuthModal } = useReLifeStore();

  const availableItems = items.filter(
    (item) => item.status === 'available' && item.intent === 'Donate'
  );

  const handleGivePress = () => {
    if (!currentUser) {
      openAuthModal({
        defaultAccountType: 'user',
        reason: 'Sign up or log in as an Individual to snap & give an item.',
        onSuccess: () => router.navigate('/give'),
      });
      return;
    }
    router.navigate('/give');
  };

  const handleIntentPress = (intent: ItemIntent) => {
    setSelectedIntent(intent);
    if (!currentUser) {
      openAuthModal({
        defaultAccountType: 'user',
        reason: 'Sign up or log in as an Individual to snap & give an item.',
        onSuccess: () => router.navigate('/give'),
      });
      return;
    }
    router.navigate('/give');
  };

  const handleHomeRequestPress = (itemTitle: string) => {
    if (!currentUser) {
      openAuthModal({
        defaultAccountType: 'organisation',
        reason: `Sign up or log in as an Organisation to request "${itemTitle}".`,
        onSuccess: () => router.navigate('/needs'),
      });
      return;
    }
    router.navigate('/needs');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <RelifeHeader />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[
            'rgba(89, 201, 165, 0.36)',
            'rgba(0, 188, 175, 0.22)',
            'rgba(255, 255, 255, 0.96)',
            Palette.white,
          ]}
          locations={[0, 0.35, 0.78, 1]}
          start={{ x: 0.05, y: 0 }}
          end={{ x: 0.9, y: 0.95 }}
          style={styles.heroGradient}>
          <View style={styles.heroInner}>
            <View style={styles.eyebrowPill}>
              <Ionicons name="sparkles-outline" size={14} color={Palette.seaweed} />
              <Text style={styles.eyebrowText}>Snap it. We&apos;ll fill in the rest.</Text>
            </View>

            <Text style={styles.heroTitle}>
              Every unwanted thing deserves a{' '}
              <Text style={styles.heroTitleAccent}>second life.</Text>
            </Text>

            <Text style={styles.heroSubtitle}>
              Photograph an item and ReLife suggests whether to reuse, repair, donate, recycle
              &mdash; or pass it on to orphanages and shelters asking for it.
            </Text>

            <View style={styles.ctaGroup}>
              <Pressable
                onPress={handleGivePress}
                style={({ pressed }) => [
                  styles.pillBtn,
                  styles.pillBtnPrimary,
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="camera-outline" size={18} color={Palette.white} />
                <Text style={styles.pillBtnPrimaryText}>Give an item</Text>
              </Pressable>

              <Pressable
                onPress={() => router.navigate('/needs')}
                style={({ pressed }) => [
                  styles.pillBtn,
                  styles.pillBtnSecondary,
                  pressed && styles.pressed,
                ]}>
                <MaterialCommunityIcons
                  name="hand-heart-outline"
                  size={18}
                  color={Palette.ink}
                />
                <Text style={styles.pillBtnSecondaryText}>See what&apos;s needed</Text>
              </Pressable>
            </View>

            <View style={styles.intentRow}>
              {INTENT_PILLS.map((pill) => (
                <Pressable
                  key={pill.label}
                  onPress={() => handleIntentPress(pill.label)}
                  style={({ pressed }) => [
                    styles.intentPill,
                    { backgroundColor: pill.bg },
                    pill.border ? { borderWidth: 1.5, borderColor: pill.border } : null,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.intentPillText, { color: pill.text }]}>
                    {pill.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </LinearGradient>

        <View style={styles.sectionsContainer}>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Organisations need</Text>
              <Pressable
                onPress={() => router.navigate('/needs')}
                style={({ pressed }) => pressed && styles.pressed}>
                <Text style={styles.sectionLink}>All needs &rarr;</Text>
              </Pressable>
            </View>

            {requests.length === 0 ? (
              <Text style={styles.emptyText}>No requests yet.</Text>
            ) : (
              <View style={styles.cardList}>
                {requests.slice(0, 4).map((req) => (
                  <View key={req.id} style={styles.card}>
                    <View style={styles.cardRowTop}>
                      <Text style={styles.cardTitle}>{req.itemTitle}</Text>
                      <View
                        style={[
                          styles.statusBadge,
                          req.status === 'approved'
                            ? styles.badgeMint
                            : req.status === 'declined'
                              ? styles.badgeDanger
                              : styles.badgeTeal,
                        ]}>
                        <Text
                          style={[
                            styles.statusBadgeText,
                            req.status === 'declined'
                              ? { color: Palette.danger }
                              : { color: Palette.ink },
                          ]}>
                          {req.status}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.cardMeta}>Requested by {req.requesterName}</Text>
                    {req.message ? (
                      <Text style={styles.cardMessage}>&ldquo;{req.message}&rdquo;</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recently given</Text>
            </View>

            {availableItems.length === 0 ? (
              <Text style={styles.emptyText}>Nothing listed yet &mdash; be the first.</Text>
            ) : (
              <View style={styles.cardList}>
                {availableItems.slice(0, 8).map((item) => (
                  <View key={item.id} style={styles.card}>
                    {item.photoUri ? (
                      <Image
                        source={{ uri: item.photoUri }}
                        style={styles.cardThumb}
                        contentFit="cover"
                      />
                    ) : null}
                    <View style={styles.cardRowTop}>
                      <View style={[styles.statusBadge, styles.badgeMint]}>
                        <Text style={[styles.statusBadgeText, { color: Palette.ink }]}>
                          {item.intent}
                        </Text>
                      </View>
                      <Text style={styles.cardMeta}>{item.category}</Text>
                    </View>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    {item.description ? (
                      <Text style={styles.cardDescription}>{item.description}</Text>
                    ) : null}
                    {item.clearByDeadline ? (
                      <View style={styles.deadlineRow}>
                        <Ionicons name="time-outline" size={14} color={Palette.seaweed} />
                        <Text style={styles.deadlineText}>
                          Aim to clear by {item.clearByDeadline}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.cardFooter}>
                      <View style={styles.footerLocationWrap}>
                        <Text style={styles.cardMeta}>{item.condition}</Text>
                        {item.location ? (
                          <Pressable
                            onPress={() => openInGoogleMaps(item.location)}
                            style={({ pressed }) => [
                              styles.mapLinkInline,
                              pressed && styles.pressed,
                            ]}>
                            <Ionicons
                              name="location-outline"
                              size={14}
                              color={Palette.seaweed}
                            />
                            <Text style={styles.mapLinkInlineText} numberOfLines={1}>
                              {item.location}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                      {currentUser && item.publisherEmail === currentUser.email ? (
                        <Pressable
                          onPress={() => router.navigate('/give')}
                          style={({ pressed }) => [
                            styles.smallOutlineBtn,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.smallOutlineBtnText}>Manage</Text>
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={() => handleHomeRequestPress(item.title)}
                          style={({ pressed }) => [
                            styles.smallOutlineBtn,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.smallOutlineBtnText}>Request</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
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
    backgroundColor: Palette.white,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  heroGradient: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 30,
  },
  heroInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.white,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(25, 181, 150, 0.22)',
    marginBottom: 18,
  },
  eyebrowText: {
    fontSize: 13,
    fontWeight: '500',
    color: Palette.ink,
  },
  heroTitle: {
    fontFamily: Fonts.serif,
    fontSize: 38,
    lineHeight: 43,
    fontWeight: '700',
    color: Palette.ink,
    letterSpacing: -0.6,
    marginBottom: 14,
    maxWidth: 340,
  },
  heroTitleAccent: {
    fontFamily: Fonts.serif,
    fontStyle: 'italic',
    color: Palette.seaweed,
  },
  heroSubtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: Palette.muted,
    marginBottom: 22,
    maxWidth: 420,
  },
  ctaGroup: {
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 24,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
    minWidth: 200,
  },
  pillBtnPrimary: {
    backgroundColor: Palette.seaweed,
  },
  pillBtnPrimaryText: {
    color: Palette.white,
    fontSize: 15,
    fontWeight: '600',
  },
  pillBtnSecondary: {
    backgroundColor: Palette.mintLeaf,
  },
  pillBtnSecondaryText: {
    color: Palette.ink,
    fontSize: 15,
    fontWeight: '600',
  },
  intentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    maxWidth: 380,
  },
  intentPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  intentPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionsContainer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    gap: 28,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.serif,
    fontSize: 24,
    fontWeight: '700',
    color: Palette.ink,
  },
  sectionLink: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  emptyText: {
    fontSize: 15,
    color: Palette.muted,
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
  cardRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.ink,
    flexShrink: 1,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: Palette.ink,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  deadlineText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  cardMeta: {
    fontSize: 13,
    color: Palette.muted,
  },
  cardMessage: {
    fontSize: 14,
    fontStyle: 'italic',
    color: Palette.ink,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  footerLocationWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  mapLinkInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 1,
  },
  mapLinkInlineText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.seaweed,
    textDecorationLine: 'underline',
    flexShrink: 1,
  },
  statusBadge: {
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
  badgeDanger: {
    backgroundColor: Palette.dangerBg,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  smallOutlineBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Palette.seaweed,
    backgroundColor: Palette.white,
  },
  smallOutlineBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  pressed: {
    opacity: 0.78,
  },
});
