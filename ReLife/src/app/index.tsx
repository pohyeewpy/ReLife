import * as Device from 'expo-device';
import { Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

<<<<<<< Updated upstream
import { AnimatedIcon } from '@/components/animated-icon';
import { HintRow } from '@/components/hint-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

function getDevMenuHint() {
  if (Platform.OS === 'web') {
    return <ThemedText type="small">use browser devtools</ThemedText>;
  }
  if (Device.isDevice) {
    return (
      <ThemedText type="small">
        shake device or press <ThemedText type="code">m</ThemedText> in terminal
      </ThemedText>
    );
  }
  const shortcut = Platform.OS === 'android' ? 'cmd+m (or ctrl+m)' : 'cmd+d';
  return (
    <ThemedText type="small">
      press <ThemedText type="code">{shortcut}</ThemedText>
    </ThemedText>
  );
}

export default function HomeScreen() {
=======
import { RelifeHeader } from '@/components/relife-header';
import { Fonts, MaxContentWidth, Palette } from '@/constants/theme';
import { useReLifeStore } from '@/context/relife-store';
import { openInGoogleMaps } from '@/utils/maps';

export default function HomeScreen() {
  const router = useRouter();
  const { currentUser, items, categoryRequests, openAuthModal } = useReLifeStore();

  const availableItems = items.filter((item) => item.status === 'available');

  const handleRequestCategoryPress = () => {
    router.navigate('/request-item');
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

>>>>>>> Stashed changes
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.heroSection}>
          <AnimatedIcon />
          <ThemedText type="title" style={styles.title}>
            Welcome to&nbsp;Expo
          </ThemedText>
        </ThemedView>

<<<<<<< Updated upstream
        <ThemedText type="code" style={styles.code}>
          get started
        </ThemedText>

        <ThemedView type="backgroundElement" style={styles.stepContainer}>
          <HintRow
            title="Try editing"
            hint={<ThemedText type="code">src/app/index.tsx</ThemedText>}
          />
          <HintRow title="Dev tools" hint={getDevMenuHint()} />
          <HintRow
            title="Fresh start"
            hint={<ThemedText type="code">npm run reset-project</ThemedText>}
          />
        </ThemedView>

        {Platform.OS === 'web' && <WebBadge />}
      </SafeAreaView>
    </ThemedView>
=======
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
              <Ionicons name="heart-outline" size={14} color={Palette.seaweed} />
              <Text style={styles.eyebrowText}>Request what your community needs.</Text>
            </View>

            <Text style={styles.heroTitle}>
              Get the items that matter{' '}
              <Text style={styles.heroTitleAccent}>most.</Text>
            </Text>

            <Text style={styles.heroSubtitle}>
              Share the categories your household or organisation needs &mdash; from furniture and
              clean clothes to books, toys, and working appliances &mdash; so generous donors can
              reach you directly.
            </Text>

            <View style={styles.ctaGroup}>
              <Pressable
                onPress={handleRequestCategoryPress}
                style={({ pressed }) => [
                  styles.pillBtn,
                  styles.pillBtnPrimary,
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="add-circle-outline" size={18} color={Palette.white} />
                <Text style={styles.pillBtnPrimaryText}>Request items by category</Text>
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
                <Text style={styles.pillBtnSecondaryText}>Browse &amp; manage needs</Text>
              </Pressable>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.sectionsContainer}>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Organisations need</Text>
              <Pressable
                onPress={() => router.navigate('/request-item')}
                style={({ pressed }) => pressed && styles.pressed}>
                <Text style={styles.sectionLink}>+ New request</Text>
              </Pressable>
            </View>

            {categoryRequests.length === 0 ? (
              <Text style={styles.emptyText}>No category requests yet.</Text>
            ) : (
              <View style={styles.cardList}>
                {categoryRequests.slice(0, 4).map((req) => (
                  <View key={req.id} style={styles.card}>
                    <View style={styles.cardRowTop}>
                      <Text style={styles.cardTitle}>{req.title}</Text>
                      <View
                        style={[
                          styles.statusBadge,
                          req.urgency === 'High'
                            ? styles.badgeDanger
                            : req.status === 'open'
                              ? styles.badgeMint
                              : styles.badgeTeal,
                        ]}>
                        <Text
                          style={[
                            styles.statusBadgeText,
                            req.urgency === 'High'
                              ? { color: Palette.danger }
                              : { color: Palette.ink },
                          ]}>
                          {req.urgency}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.cardMeta}>Requested by {req.requesterName}</Text>
                    <View style={styles.tagWrap}>
                      {req.categories.map((cat) => (
                        <View key={cat} style={[styles.statusBadge, styles.badgeMint]}>
                          <Text style={[styles.statusBadgeText, { color: Palette.ink }]}>
                            {cat}
                          </Text>
                        </View>
                      ))}
                      {req.specificItems.map((sub) => (
                        <View key={sub} style={styles.subChip}>
                          <Text style={styles.subChipText}>{sub}</Text>
                        </View>
                      ))}
                    </View>
                    {req.notes ? (
                      <Text style={styles.cardDescription}>{req.notes}</Text>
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
                {availableItems.slice(0, 4).map((item) => (
                  <View key={item.id} style={styles.card}>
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
                      <Pressable
                        onPress={() => handleHomeRequestPress(item.title)}
                        style={({ pressed }) => [styles.smallOutlineBtn, pressed && styles.pressed]}>
                        <Text style={styles.smallOutlineBtnText}>Request</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
>>>>>>> Stashed changes
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  title: {
    textAlign: 'center',
  },
  code: {
    textTransform: 'uppercase',
  },
  stepContainer: {
    gap: Spacing.three,
    alignSelf: 'stretch',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
    borderRadius: Spacing.four,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  subChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  subChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.ink,
  },
});
