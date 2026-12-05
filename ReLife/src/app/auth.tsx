import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RelifeHeader } from '@/components/relife-header';
import { Fonts, MaxContentWidth, Palette } from '@/constants/theme';
import { UserRole, useReLifeStore } from '@/context/relife-store';

export default function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ redirect?: string }>();
  const { currentUser, signIn, signOut, setRole } = useReLifeStore();

  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('publisher');
  const [error, setError] = useState<string | null>(null);

  const redirectTarget = params.redirect === '/give' ? '/give' : '/';

  const handleSubmit = () => {
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name to sign up.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    setError(null);
    signIn({
      name: mode === 'signup' ? name : undefined,
      email,
      role: selectedRole,
    });
    router.replace(redirectTarget);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <RelifeHeader />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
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
                    <Ionicons name="person" size={26} color={Palette.white} />
                  </View>
                  <View style={styles.profileInfo}>
                    <Text style={styles.cardTitle}>{currentUser.name}</Text>
                    <Text style={styles.subtitle}>{currentUser.email}</Text>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Active Role</Text>
                  <View style={styles.roleRow}>
                    {(['publisher', 'requester'] as const).map((r) => {
                      const active = currentUser.role === r;
                      return (
                        <Pressable
                          key={r}
                          onPress={() => setRole(r)}
                          style={[styles.roleChip, active && styles.roleChipActive]}>
                          <Text
                            style={[
                              styles.roleChipText,
                              active && styles.roleChipTextActive,
                            ]}>
                            {r === 'publisher' ? 'Publisher' : 'Requester'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <Pressable
                  onPress={() => router.replace('/give')}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                  <Ionicons name="camera-outline" size={18} color={Palette.white} />
                  <Text style={styles.primaryBtnText}>Snap &amp; Analyse an Item</Text>
                </Pressable>

                <Pressable
                  onPress={signOut}
                  style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressed]}>
                  <Text style={styles.outlineBtnText}>Sign out</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.card}>
                <View style={styles.badgeRow}>
                  <MaterialCommunityIcons name="recycle" size={16} color={Palette.seaweed} />
                  <Text style={styles.badgeText}>
                    {params.redirect === '/give'
                      ? 'Sign up or log in to snap & give an item'
                      : 'Welcome to ReLife'}
                  </Text>
                </View>

                <Text style={styles.title}>
                  {mode === 'signup' ? 'Create your account' : 'Welcome back'}
                </Text>
                <Text style={styles.subtitle}>
                  {mode === 'signup'
                    ? 'Join ReLife to photograph items, get second-life suggestions, and share with your community.'
                    : 'Log in to snap an item and publish it for reuse, repair, or donation.'}
                </Text>

                <View style={styles.segmentRow}>
                  <Pressable
                    onPress={() => {
                      setMode('signup');
                      setError(null);
                    }}
                    style={[styles.segmentBtn, mode === 'signup' && styles.segmentBtnActive]}>
                    <Text
                      style={[
                        styles.segmentText,
                        mode === 'signup' && styles.segmentTextActive,
                      ]}>
                      Sign up
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setMode('login');
                      setError(null);
                    }}
                    style={[styles.segmentBtn, mode === 'login' && styles.segmentBtnActive]}>
                    <Text
                      style={[
                        styles.segmentText,
                        mode === 'login' && styles.segmentTextActive,
                      ]}>
                      Log in
                    </Text>
                  </Pressable>
                </View>

                {error ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                {mode === 'signup' ? (
                  <View style={styles.field}>
                    <Text style={styles.label}>Full Name *</Text>
                    <TextInput
                      value={name}
                      onChangeText={(v) => {
                        setName(v);
                        if (error) setError(null);
                      }}
                      placeholder="e.g., Alex Tan"
                      placeholderTextColor={Palette.muted}
                      style={styles.input}
                    />
                  </View>
                ) : null}

                <View style={styles.field}>
                  <Text style={styles.label}>Email *</Text>
                  <TextInput
                    value={email}
                    onChangeText={(v) => {
                      setEmail(v);
                      if (error) setError(null);
                    }}
                    placeholder="you@example.com"
                    placeholderTextColor={Palette.muted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Password *</Text>
                  <TextInput
                    value={password}
                    onChangeText={(v) => {
                      setPassword(v);
                      if (error) setError(null);
                    }}
                    placeholder="Minimum 4 characters"
                    placeholderTextColor={Palette.muted}
                    secureTextEntry
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>I want to</Text>
                  <View style={styles.roleRow}>
                    <Pressable
                      onPress={() => setSelectedRole('publisher')}
                      style={[
                        styles.roleChip,
                        selectedRole === 'publisher' && styles.roleChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.roleChipText,
                          selectedRole === 'publisher' && styles.roleChipTextActive,
                        ]}>
                        Give items
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setSelectedRole('requester')}
                      style={[
                        styles.roleChip,
                        selectedRole === 'requester' && styles.roleChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.roleChipText,
                          selectedRole === 'requester' && styles.roleChipTextActive,
                        ]}>
                        Request items
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={handleSubmit}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                  <Text style={styles.primaryBtnText}>
                    {mode === 'signup' ? 'Create Account & Continue' : 'Log In & Continue'}
                  </Text>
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
    gap: 15,
  },
  badgeRow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.ink,
  },
  title: {
    fontFamily: Fonts.serif,
    fontSize: 28,
    fontWeight: '700',
    color: Palette.ink,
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
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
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
  errorBox: {
    backgroundColor: Palette.dangerBg,
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    color: Palette.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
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
    marginTop: 4,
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
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Palette.seaweed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  pressed: {
    opacity: 0.78,
  },
});
