import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Fonts, Palette } from '@/constants/theme';
import { AccountType, useReLifeStore } from '@/context/relife-store';

function getPasswordChecks(pw: string) {
  return [
    { label: 'At least 12 characters', met: pw.length >= 12 },
    { label: 'Uppercase letter (A-Z)', met: /[A-Z]/.test(pw) },
    { label: 'Lowercase letter (a-z)', met: /[a-z]/.test(pw) },
    { label: 'Number (0-9)', met: /[0-9]/.test(pw) },
    { label: 'Special symbol (!@#$...)', met: /[^A-Za-z0-9]/.test(pw) },
  ];
}

function AuthModalForm({
  initialAccountType,
  reason,
  onClose,
}: {
  initialAccountType: AccountType;
  reason: string | null;
  onClose: () => void;
}) {
  const { registerAccount, loginAccount } = useReLifeStore();
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [accountType, setAccountType] = useState<AccountType>(initialAccountType);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordChecks = getPasswordChecks(password);
  const passwordValid = passwordChecks.every((rule) => rule.met);

  const handleSubmit = () => {
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        setError(
          accountType === 'organisation'
            ? 'Please enter your organisation name.'
            : 'Please enter your name.'
        );
        return;
      }
      if (!passwordValid) {
        const missing = passwordChecks
          .filter((rule) => !rule.met)
          .map((rule) => rule.label.toLowerCase());
        setError(`Password needs: ${missing.join(', ')}.`);
        return;
      }

      const res = registerAccount({ name, email, password, accountType });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setError(null);
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    const res = loginAccount({ email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
  };

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <Image
            source={require('@/assets/images/Logo.jpg')}
            style={styles.brandLogo}
            contentFit="contain"
          />
        </View>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Close sign in popup"
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}>
          <Ionicons name="close" size={20} color={Palette.muted} />
        </Pressable>
      </View>

      {reason ? (
        <View style={styles.reasonBanner}>
          <Ionicons name="information-circle-outline" size={16} color={Palette.seaweed} />
          <Text style={styles.reasonText}>{reason}</Text>
        </View>
      ) : null}

      <Text style={styles.title}>
        {mode === 'signup' ? 'Create an account' : 'Log in to ReLife'}
      </Text>

      <View style={styles.segmentRow}>
        <Pressable
          onPress={() => {
            setMode('signup');
            setError(null);
          }}
          style={[styles.segmentBtn, mode === 'signup' && styles.segmentBtnActive]}>
          <Text
            style={[styles.segmentText, mode === 'signup' && styles.segmentTextActive]}>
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
            style={[styles.segmentText, mode === 'login' && styles.segmentTextActive]}>
            Log in
          </Text>
        </Pressable>
      </View>

      {mode === 'signup' ? (
        <View style={styles.field}>
          <Text style={styles.label}>Account type</Text>
          <View style={styles.typeGrid}>
            <Pressable
              onPress={() => setAccountType('user')}
              style={[
                styles.typeCard,
                accountType === 'user' && styles.typeCardActive,
              ]}>
              <View style={styles.typeCardHeader}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={accountType === 'user' ? Palette.seaweed : Palette.muted}
                />
                <Text
                  style={[
                    styles.typeTitle,
                    accountType === 'user' && styles.typeTitleActive,
                  ]}>
                  Individual
                </Text>
              </View>
              <Text style={styles.typeDesc}>
                Share items to reuse, repair, or donate to organisations
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setAccountType('organisation')}
              style={[
                styles.typeCard,
                accountType === 'organisation' && styles.typeCardActive,
              ]}>
              <View style={styles.typeCardHeader}>
                <Ionicons
                  name="business-outline"
                  size={18}
                  color={accountType === 'organisation' ? Palette.seaweed : Palette.muted}
                />
                <Text
                  style={[
                    styles.typeTitle,
                    accountType === 'organisation' && styles.typeTitleActive,
                  ]}>
                  Organisation
                </Text>
              </View>
              <Text style={styles.typeDesc}>
                Orphanage, shelter, or group requesting needed items
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {mode === 'signup' ? (
        <View style={styles.field}>
          <Text style={styles.label}>
            {accountType === 'organisation' ? 'Organisation Name *' : 'Your Name *'}
          </Text>
          <TextInput
            value={name}
            onChangeText={(v) => {
              setName(v);
              if (error) setError(null);
            }}
            placeholder={
              accountType === 'organisation'
                ? 'e.g., Hope Children Shelter'
                : 'e.g., Alex Tan'
            }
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
        <View style={styles.passwordRow}>
          <TextInput
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (error) setError(null);
            }}
            placeholder="Min 12 chars, A-z, 0-9, symbol"
            placeholderTextColor={Palette.muted}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.passwordInput}
          />
          <Pressable
            onPress={() => setShowPassword((prev) => !prev)}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            style={({ pressed }) => [styles.eyeBtn, pressed && styles.pressed]}>
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={Palette.muted}
            />
          </Pressable>
        </View>

        {mode === 'signup' ? (
          <View style={styles.rulesList}>
            {passwordChecks.map((rule) => (
              <View key={rule.label} style={styles.ruleItem}>
                <Ionicons
                  name={rule.met ? 'checkmark-circle' : 'ellipse-outline'}
                  size={14}
                  color={rule.met ? Palette.seaweed : Palette.muted}
                />
                <Text style={[styles.ruleText, rule.met && styles.ruleTextMet]}>
                  {rule.label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <Pressable
        onPress={handleSubmit}
        style={({ pressed }) => [styles.submitBtn, pressed && styles.pressed]}>
        <Text style={styles.submitBtnText}>
          {mode === 'signup'
            ? `Sign up as ${accountType === 'organisation' ? 'Organisation' : 'Individual'}`
            : 'Log in & Continue'}
        </Text>
      </Pressable>
    </View>
  );
}

export function AuthModal() {
  const { authModalVisible, authModalDefaultType, authModalReason, closeAuthModal } =
    useReLifeStore();

  return (
    <Modal
      visible={authModalVisible}
      transparent
      animationType="fade"
      onRequestClose={closeAuthModal}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeAuthModal} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrap}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {authModalVisible ? (
              <AuthModalForm
                key={`${authModalDefaultType}-${authModalReason ?? 'default'}`}
                initialAccountType={authModalDefaultType}
                reason={authModalReason}
                onClose={closeAuthModal}
              />
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 46, 39, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  keyboardWrap: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    maxHeight: '92%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: Palette.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 20,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogo: {
    width: 96,
    height: 38,
    borderRadius: 8,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Palette.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.mintLeaf,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  reasonText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: Palette.ink,
  },
  title: {
    fontFamily: Fonts.serif,
    fontSize: 24,
    fontWeight: '700',
    color: Palette.ink,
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
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.ink,
  },
  typeGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  typeCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Palette.border,
    borderRadius: 12,
    padding: 11,
    backgroundColor: Palette.white,
    gap: 4,
  },
  typeCardActive: {
    borderColor: Palette.seaweed,
    backgroundColor: 'rgba(89, 201, 165, 0.16)',
  },
  typeCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.muted,
  },
  typeTitleActive: {
    color: Palette.ink,
  },
  typeDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: Palette.muted,
  },
  errorBox: {
    backgroundColor: Palette.dangerBg,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    color: Palette.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 15,
    color: Palette.ink,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingLeft: 13,
    paddingRight: 6,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
    color: Palette.ink,
  },
  eyeBtn: {
    padding: 8,
  },
  rulesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  ruleText: {
    fontSize: 11,
    color: Palette.muted,
    fontWeight: '500',
  },
  ruleTextMet: {
    color: Palette.ink,
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: Palette.seaweed,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: 2,
  },
  submitBtnText: {
    color: Palette.white,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
