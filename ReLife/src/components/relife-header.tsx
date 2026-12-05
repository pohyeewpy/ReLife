import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/theme';
import { useReLifeStore } from '@/context/relife-store';

export function RelifeHeader() {
  const router = useRouter();
  const { currentUser, openAuthModal } = useReLifeStore();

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

  return (
    <View style={styles.header}>
      <Pressable
        onPress={() => router.navigate('/')}
        accessibilityLabel="Go to Home"
        style={({ pressed }) => [styles.brandBtn, pressed && styles.pressed]}>
        <Image
          source={require('@/assets/images/Logo.jpg')}
          style={styles.brandLogo}
          contentFit="contain"
        />
      </Pressable>

      <View style={styles.rightActions}>
        <Pressable
          onPress={() => router.navigate('/needs')}
          style={({ pressed }) => [styles.navLink, pressed && styles.pressed]}>
          <Text style={styles.navLinkText}>Needs</Text>
        </Pressable>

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
    paddingVertical: 10,
    backgroundColor: Palette.white,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(89, 201, 165, 0.28)',
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogo: {
    width: 112,
    height: 44,
    borderRadius: 10,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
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
});
