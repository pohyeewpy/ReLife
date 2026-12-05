import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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
  REQUEST_CATEGORY_CATALOG,
  RequestCategoryName,
  RequestUrgency,
  useReLifeStore,
} from '@/context/relife-store';

const URGENCY_OPTIONS: RequestUrgency[] = ['Low', 'Medium', 'High'];
const CONDITION_OPTIONS = [
  'Like New',
  'Good / Working',
  'Clean & Complete',
  'Any Usable',
];

export default function RequestItemScreen() {
  const router = useRouter();
  const { currentUser, createCategoryRequest, openAuthModal } = useReLifeStore();

  const [selectedCategories, setSelectedCategories] = useState<RequestCategoryName[]>([]);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [customItemText, setCustomItemText] = useState('');
  const [title, setTitle] = useState('');
  const [urgency, setUrgency] = useState<RequestUrgency>('Medium');
  const [preferredCondition, setPreferredCondition] = useState('Good / Working');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const toggleCategory = (catName: RequestCategoryName) => {
    setError(null);
    setSelectedCategories((prev) =>
      prev.includes(catName) ? prev.filter((c) => c !== catName) : [...prev, catName]
    );
  };

  const toggleSpecificItem = (itemLabel: string) => {
    setSelectedItems((prev) =>
      prev.includes(itemLabel) ? prev.filter((i) => i !== itemLabel) : [...prev, itemLabel]
    );
  };

  const handleAddCustomItem = () => {
    const trimmed = customItemText.trim();
    if (!trimmed) return;
    if (!selectedItems.includes(trimmed)) {
      setSelectedItems((prev) => [...prev, trimmed]);
    }
    setCustomItemText('');
  };

  const resetForm = () => {
    setSelectedCategories([]);
    setSelectedItems([]);
    setCustomItemText('');
    setTitle('');
    setUrgency('Medium');
    setPreferredCondition('Good / Working');
    setLocation('');
    setNotes('');
    setError(null);
  };

  const submitWithActor = (actorOverride?: NonNullable<typeof currentUser>) => {
    const finalItems = customItemText.trim()
      ? Array.from(new Set([...selectedItems, customItemText.trim()]))
      : selectedItems;

    createCategoryRequest({
      title,
      categories: selectedCategories,
      specificItems: finalItems,
      urgency,
      preferredCondition,
      location,
      notes,
      requesterOverride: actorOverride,
    });

    resetForm();
    router.replace('/needs');
  };

  const handleSubmit = () => {
    if (selectedCategories.length === 0) {
      setError('Please select at least one item category you want to request.');
      return;
    }

    if (!currentUser) {
      openAuthModal({
        defaultAccountType: 'organisation',
        reason: 'Sign up or log in to publish your item request.',
        onSuccess: (user) => {
          submitWithActor(user);
        },
      });
      return;
    }

    submitWithActor();
  };

  const activeCategoryConfigs = REQUEST_CATEGORY_CATALOG.filter((cat) =>
    selectedCategories.includes(cat.name)
  );

  const allCatalogSuggestions = REQUEST_CATEGORY_CATALOG.flatMap((c) => c.suggestions);
  const customAddedItems = selectedItems.filter(
    (item) => !allCatalogSuggestions.includes(item)
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <RelifeHeader />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.inner}>
            {/* Top Back + Heading */}
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
              <Ionicons name="arrow-back" size={18} color={Palette.seaweed} />
              <Text style={styles.backBtnText}>Back to Needs</Text>
            </Pressable>

            <View>
              <Text style={styles.pageTitle}>Request Items</Text>
              <Text style={styles.pageSubtitle}>
                Choose generic categories and specific items your household or organisation needs.
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={Palette.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Step 1: Generic Categories */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>1. Select Categories *</Text>
              <Text style={styles.sectionHint}>
                Tap one or more generic item types you want to collect.
              </Text>

              <View style={styles.categoryGrid}>
                {REQUEST_CATEGORY_CATALOG.map((cat) => {
                  const selected = selectedCategories.includes(cat.name);
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => toggleCategory(cat.name)}
                      style={({ pressed }) => [
                        styles.categoryTile,
                        selected && styles.categoryTileActive,
                        pressed && styles.pressed,
                      ]}>
                      <Ionicons
                        name={cat.icon as keyof typeof Ionicons.glyphMap}
                        size={24}
                        color={selected ? Palette.white : Palette.seaweed}
                      />
                      <Text
                        style={[
                          styles.categoryTileText,
                          selected && styles.categoryTileTextActive,
                        ]}>
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Step 2: Specific Sub-Items */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>2. Specific Items (Optional)</Text>
              <Text style={styles.sectionHint}>
                Pick examples from your selected categories or add your own.
              </Text>

              {activeCategoryConfigs.length === 0 ? (
                <View style={styles.emptyHintBox}>
                  <Text style={styles.emptyHintText}>
                    Tap a category above to see quick-pick items (e.g., Sofa, Chairs, Storybooks,
                    Toys).
                  </Text>
                </View>
              ) : (
                <View style={styles.suggestionGroups}>
                  {activeCategoryConfigs.map((cat) => (
                    <View key={cat.id} style={styles.suggestionGroup}>
                      <Text style={styles.groupLabel}>{cat.name}</Text>
                      <View style={styles.chipWrap}>
                        {cat.suggestions.map((itemLabel) => {
                          const active = selectedItems.includes(itemLabel);
                          return (
                            <Pressable
                              key={itemLabel}
                              onPress={() => toggleSpecificItem(itemLabel)}
                              style={[styles.chip, active && styles.chipActive]}>
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {active ? '✓ ' : '+ '}
                                {itemLabel}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Custom Item Input */}
              <View style={styles.customRow}>
                <TextInput
                  value={customItemText}
                  onChangeText={setCustomItemText}
                  onSubmitEditing={handleAddCustomItem}
                  placeholder="Add custom item (e.g., Recliner chair)..."
                  placeholderTextColor={Palette.muted}
                  style={styles.customInput}
                  returnKeyType="done"
                />
                <Pressable
                  onPress={handleAddCustomItem}
                  style={({ pressed }) => [styles.addChipBtn, pressed && styles.pressed]}>
                  <Text style={styles.addChipBtnText}>Add</Text>
                </Pressable>
              </View>

              {customAddedItems.length > 0 ? (
                <View style={styles.chipWrap}>
                  {customAddedItems.map((itemLabel) => (
                    <Pressable
                      key={itemLabel}
                      onPress={() => toggleSpecificItem(itemLabel)}
                      style={[styles.chip, styles.chipActive]}>
                      <Text style={[styles.chipText, styles.chipTextActive]}>
                        {itemLabel} ✕
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            {/* Step 3: Request Details */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>3. Request Details</Text>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Request Title (optional)</Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g., Lounge Furniture for Elderly Residents"
                  placeholderTextColor={Palette.muted}
                  style={styles.input}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Urgency</Text>
                <View style={styles.segmentRow}>
                  {URGENCY_OPTIONS.map((level) => {
                    const active = urgency === level;
                    return (
                      <Pressable
                        key={level}
                        onPress={() => setUrgency(level)}
                        style={[styles.segmentBtn, active && styles.segmentBtnActive]}>
                        <Text
                          style={[
                            styles.segmentText,
                            active && styles.segmentTextActive,
                          ]}>
                          {level}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Preferred Condition</Text>
                <View style={styles.chipWrap}>
                  {CONDITION_OPTIONS.map((cond) => {
                    const active = preferredCondition === cond;
                    return (
                      <Pressable
                        key={cond}
                        onPress={() => setPreferredCondition(cond)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {cond}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Drop-off / Pickup Location</Text>
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="e.g., 123 Silver Oak Ave, North District"
                  placeholderTextColor={Palette.muted}
                  style={styles.input}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Notes for Donors</Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Mention quantities, drop-off hours, or special requirements..."
                  placeholderTextColor={Palette.muted}
                  style={[styles.input, styles.textArea]}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>

            {/* Submit Button */}
            <Pressable
              onPress={handleSubmit}
              style={({ pressed }) => [styles.submitBtn, pressed && styles.pressed]}>
              <Ionicons name="checkmark-circle-outline" size={20} color={Palette.white} />
              <Text style={styles.submitBtnText}>Publish Item Request</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
    paddingBottom: 42,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: 14,
  },
  backBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.seaweed,
  },
  pageTitle: {
    fontFamily: Fonts.serif,
    fontSize: 28,
    fontWeight: '700',
    color: Palette.ink,
  },
  pageSubtitle: {
    fontSize: 14,
    color: Palette.muted,
    marginTop: 4,
    lineHeight: 20,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.dangerBg,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Palette.danger,
  },
  sectionCard: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.ink,
  },
  sectionHint: {
    fontSize: 13,
    color: Palette.muted,
    marginTop: -4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  categoryTile: {
    width: '48%',
    minHeight: 82,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1.5,
    borderColor: Palette.border,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  categoryTileActive: {
    backgroundColor: Palette.seaweed,
    borderColor: Palette.seaweed,
  },
  categoryTileText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.ink,
    textAlign: 'center',
  },
  categoryTileTextActive: {
    color: Palette.white,
  },
  emptyHintBox: {
    backgroundColor: Palette.surfaceTint,
    borderRadius: 10,
    padding: 12,
  },
  emptyHintText: {
    fontSize: 13,
    color: Palette.muted,
    lineHeight: 19,
  },
  suggestionGroups: {
    gap: 12,
  },
  suggestionGroup: {
    gap: 6,
  },
  groupLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Palette.surfaceTint,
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
    color: Palette.ink,
  },
  chipTextActive: {
    color: Palette.white,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  customInput: {
    flex: 1,
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Palette.ink,
  },
  addChipBtn: {
    backgroundColor: Palette.seaweed,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addChipBtnText: {
    color: Palette.white,
    fontSize: 13,
    fontWeight: '700',
  },
  field: {
    gap: 6,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.ink,
  },
  input: {
    backgroundColor: Palette.surfaceTint,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Palette.ink,
  },
  textArea: {
    minHeight: 82,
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
    fontSize: 13,
    fontWeight: '600',
    color: Palette.muted,
  },
  segmentTextActive: {
    color: Palette.white,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.seaweed,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 4,
  },
  submitBtnText: {
    color: Palette.white,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
