import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RelifeHeader } from '@/components/relife-header';
import { Fonts, MaxContentWidth, Palette } from '@/constants/theme';
import { AccountType, useReLifeStore } from '@/context/relife-store';

export default function AccountScreen() {
  const router = useRouter();
  const { currentUser, signOut, setAccountType, openAuthModal } = useReLifeStore();

  const handleSwitchType = (nextType: AccountType) => {
    setAccountType(nextType);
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
            'rgba(89, 201, 165, 0.28)',
            'rgba(0, 188, 175, 0.16)',
            Palette.surfaceTint,
          ]}
          style={styles.heroBand}>
          <View style={styles.inner}>
            {currentUser ? (
              <View style={styles.card}>
                <View style={styles.profileHeader}>
                  <View style={styles.avatarCircle}>
                    <Ionicons
                      name={
                        currentUser.accountType === 'organisation' ? 'business' : 'person'
                      }
                      size={26}
                      color={Palette.white}
                    />
                  </View>
                  <View style={styles.profileInfo}>
                    <Text style={styles.cardTitle}>{currentUser.name}</Text>
                    <Text style={styles.subtitle}>{currentUser.email}</Text>
                    <View style={styles.roleBadge}>
                      <Text style={styles.roleBadgeText}>
                        {currentUser.accountType === 'organisation'
                          ? 'Organisation'
                          : 'Individual (Normal User)'}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Account Type</Text>
                  <View style={styles.roleRow}>
                    <Pressable
                      onPress={() => handleSwitchType('user')}
                      style={[
                        styles.roleChip,
                        currentUser.accountType === 'user' && styles.roleChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.roleChipText,
                          currentUser.accountType === 'user' && styles.roleChipTextActive,
                        ]}>
                        Individual
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleSwitchType('organisation')}
                      style={[
                        styles.roleChip,
                        currentUser.accountType === 'organisation' && styles.roleChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.roleChipText,
                          currentUser.accountType === 'organisation' &&
                            styles.roleChipTextActive,
                        ]}>
                        Organisation
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={() => router.navigate('/give')}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                  <Ionicons name="camera-outline" size={18} color={Palette.white} />
                  <Text style={styles.primaryBtnText}>Snap &amp; Analyse an Item</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    signOut();
                    router.navigate('/');
                  }}
                  style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressed]}>
                  <Text style={styles.outlineBtnText}>Sign out</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>You&apos;re not signed in</Text>
                <Text style={styles.subtitle}>
                  Sign up or log in as an Individual (to share items for reuse or donation)
                  or as an Organisation (to request needed items).
                </Text>
                <Pressable
                  onPress={() =>
                    openAuthModal({
                      defaultAccountType: 'user',
                      reason: 'Choose Individual or Organisation to continue.',
                    })
                  }
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                  <Text style={styles.primaryBtnText}>Open Sign up / Log in</Text>
                </Pressable>
              </View>
            )}
          </View>
        </LinearGradient>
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
    flexGrow: 1,
  },
  heroBand: {
    flex: 1,
    padding: 20,
    paddingBottom: 36,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 18,
    padding: 20,
    gap: 16,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Palette.seaweed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontFamily: Fonts.serif,
    fontSize: 22,
    fontWeight: '700',
    color: Palette.ink,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: Palette.muted,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(89, 201, 165, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 2,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.ink,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.ink,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.white,
    alignItems: 'center',
  },
  roleChipActive: {
    backgroundColor: Palette.mintLeaf,
    borderColor: Palette.mintLeaf,
  },
  roleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  roleChipTextActive: {
    color: Palette.ink,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.seaweed,
    paddingVertical: 14,
    borderRadius: 999,
  },
  primaryBtnText: {
    color: Palette.white,
    fontSize: 15,
    fontWeight: '600',
  },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: Palette.border,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
  },
  outlineBtnText: {
    color: Palette.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
