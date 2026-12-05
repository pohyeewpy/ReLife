import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fonts, Palette } from '@/constants/theme';
import { useReLifeStore } from '@/context/relife-store';

export function RelifeHeader() {
  const router = useRouter();
  const { currentUser, openAuthModal, signOut } = useReLifeStore();

  const handleAuthPress = () => {
    if (currentUser) {
      router.navigate('/auth');
      return;
    }
    openAuthModal({
      defaultAccountType: 'user',
      reason: 'Sign up or log in to share items or request items for your organisation.',
    });
  };

  const handleLogout = () => {
    signOut();
    router.replace('/');
  };

  return (
    <View style={styles.header}>
      <Pressable
        onPress={() => router.navigate('/')}
        style={({ pressed }) => [styles.brandBtn, pressed && styles.pressed]}>
        <MaterialCommunityIcons name="recycle" size={22} color={Palette.seaweed} />
        <Text style={styles.brandText}>ReLife</Text>
      </Pressable>

      <View style={styles.rightActions}>
        {currentUser ? (
          <Pressable
            onPress={() => router.navigate('/needs')}
            style={({ pressed }) => [styles.navLink, pressed && styles.pressed]}>
            <Text style={styles.navLinkText}>Needs</Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={handleAuthPress}
          accessibilityLabel={currentUser ? 'Account settings' : 'Sign in to ReLife'}
          style={({ pressed }) => [styles.authPill, pressed && styles.pressed]}>
          {currentUser ? (
            <View style={styles.signedInRow}>
              <Ionicons name="person-circle-outline" size={16} color={Palette.white} />
              <Text style={styles.authPillText} numberOfLines={1}>
                {currentUser.name.split(' ')[0]}
              </Text>
            </View>
          ) : (
            <Text style={styles.authPillText}>Sign in</Text>
          )}
        </Pressable>

        {currentUser ? (
          <Pressable
            onPress={handleLogout}
            accessibilityLabel="Log out"
            style={({ pressed }) => [styles.logoutPill, pressed && styles.pressed]}>
            <Ionicons name="log-out-outline" size={15} color={Palette.danger} />
            <Text style={styles.logoutPillText}>Log out</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: Palette.white,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(89, 201, 165, 0.28)',
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandText: {
    fontFamily: Fonts.serif,
    fontSize: 22,
    fontWeight: '700',
    color: Palette.ink,
    letterSpacing: -0.3,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navLink: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  navLinkText: {
    fontSize: 15,
    fontWeight: '500',
    color: Palette.ink,
  },
  authPill: {
    backgroundColor: Palette.seaweed,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    maxWidth: 130,
  },
  signedInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  authPillText: {
    color: Palette.white,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.dangerBg,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  logoutPillText: {
    color: Palette.danger,
    fontSize: 13,
    fontWeight: '600',
  },
});
