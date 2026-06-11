// src/screens/dashboard/ThemeEditor.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator,
  Alert
} from 'react-native';
import { db } from '../../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

const DEFAULT_THEME = {
  // Core Colors
  colorPrimary: '#1A1A2E',
  colorSecondary: '#16213E',
  colorAccent: '#E94560',
  colorBackground: '#F8F8F8',
  colorSurface: '#FFFFFF',
  colorTextPrimary: '#1A1A2E',
  colorTextSecondary: '#666666',
  colorTextLight: '#999999',
  colorBorder: '#E0E0E0',
  colorSuccess: '#4CAF50',
  colorWarning: '#FF9800',
  colorError: '#F44336',

  // Border Radius
  radiusSM: '8',
  radiusMD: '12',
  radiusLG: '16',
  radiusXL: '24',
  radiusFull: '999',

  // Font Sizes
  fontSizeXS: '11',
  fontSizeSM: '13',
  fontSizeMD: '15',
  fontSizeLG: '17',
  fontSizeXL: '20',
  fontSizeXXL: '24',
  fontSizeHero: '32',

  // Font Family
  fontFamily: 'System',

  // Spacing
  spacingSM: '8',
  spacingMD: '16',
  spacingLG: '24',
  spacingXL: '32',

  // Dark Mode
  darkMode: 'false',
};

const THEME_GROUPS = [
  {
    group: '🎨 Core Colors',
    type: 'color',
    fields: [
      { key: 'colorPrimary', label: 'Primary Color', desc: 'Main brand color, headers, navbar' },
      { key: 'colorSecondary', label: 'Secondary Color', desc: 'Secondary brand color' },
      { key: 'colorAccent', label: 'Accent Color', desc: 'Buttons, highlights, CTAs' },
      { key: 'colorBackground', label: 'Background Color', desc: 'Main app background' },
      { key: 'colorSurface', label: 'Surface Color', desc: 'Cards, modals, sheets' },
      { key: 'colorSuccess', label: 'Success Color', desc: 'Success states, verified badges' },
      { key: 'colorWarning', label: 'Warning Color', desc: 'Warning states' },
      { key: 'colorError', label: 'Error Color', desc: 'Error states, destructive actions' },
    ],
  },
  {
    group: '✏️ Typography Colors',
    type: 'color',
    fields: [
      { key: 'colorTextPrimary', label: 'Primary Text', desc: 'Main body text color' },
      { key: 'colorTextSecondary', label: 'Secondary Text', desc: 'Subtitles, descriptions' },
      { key: 'colorTextLight', label: 'Light Text', desc: 'Hints, placeholders, captions' },
      { key: 'colorBorder', label: 'Border Color', desc: 'Dividers, card borders, inputs' },
    ],
  },
  {
    group: '📐 Border Radius',
    type: 'number',
    fields: [
      { key: 'radiusSM', label: 'Small Radius', desc: 'Small tags, chips (px)' },
      { key: 'radiusMD', label: 'Medium Radius', desc: 'Input fields, small cards (px)' },
      { key: 'radiusLG', label: 'Large Radius', desc: 'Main cards, sheets (px)' },
      { key: 'radiusXL', label: 'XL Radius', desc: 'Modals, bottom sheets (px)' },
      { key: 'radiusFull', label: 'Full Radius', desc: 'Pill buttons, avatars (px)' },
    ],
  },
  {
    group: '🔤 Font Sizes',
    type: 'number',
    fields: [
      { key: 'fontSizeXS', label: 'XS Font', desc: 'Captions, timestamps (px)' },
      { key: 'fontSizeSM', label: 'SM Font', desc: 'Small labels, hints (px)' },
      { key: 'fontSizeMD', label: 'MD Font', desc: 'Body text (px)' },
      { key: 'fontSizeLG', label: 'LG Font', desc: 'Section titles (px)' },
      { key: 'fontSizeXL', label: 'XL Font', desc: 'Screen titles (px)' },
      { key: 'fontSizeXXL', label: 'XXL Font', desc: 'Large headings (px)' },
      { key: 'fontSizeHero', label: 'Hero Font', desc: 'Hero/splash text (px)' },
    ],
  },
  {
    group: '↔️ Spacing',
    type: 'number',
    fields: [
      { key: 'spacingSM', label: 'Small Spacing', desc: 'Tight padding/margin (px)' },
      { key: 'spacingMD', label: 'Medium Spacing', desc: 'Standard padding/margin (px)' },
      { key: 'spacingLG', label: 'Large Spacing', desc: 'Section spacing (px)' },
      { key: 'spacingXL', label: 'XL Spacing', desc: 'Screen-level spacing (px)' },
    ],
  },
  {
    group: '🔠 Font Family',
    type: 'text',
    fields: [
      { key: 'fontFamily', label: 'Font Family', desc: 'System, Inter, Poppins, Nunito etc.' },
      { key: 'darkMode', label: 'Dark Mode Default', desc: 'true or false' },
    ],
  },
];

export default function ThemeEditor() {
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState({});

  useEffect(() => { loadTheme(); }, []);

  const loadTheme = async () => {
    try {
      const snap = await getDoc(doc(db, 'config', 'theme'));
      if (snap.exists()) {
        setTheme({ ...DEFAULT_THEME, ...snap.data().values });
      }
    } catch (e) {
      Alert.alert('Error', 'Could not load theme from Firebase.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setTheme(prev => ({ ...prev, [key]: value }));
    setPendingChanges(prev => ({ ...prev, [key]: value }));
  };

  const saveTheme = async () => {
    if (Object.keys(pendingChanges).length === 0) {
      Alert.alert('No Changes', 'Nothing to save.');
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'theme'), {
        values: theme,
        updatedAt: serverTimestamp(),
        updatedBy: 'admin',
      });
      setPendingChanges({});
      Alert.alert('✅ Theme Saved', 'Main app will pick up new theme instantly.');
    } catch (e) {
      Alert.alert('Error', 'Could not save: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const resetTheme = () => {
    Alert.alert('Reset Theme', 'Reset to default theme values?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset', onPress: () => {
          setTheme(DEFAULT_THEME);
          setPendingChanges(DEFAULT_THEME);
        }
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E94560" />
        <Text style={styles.loadingText}>Loading theme...</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>🎨 Live Theme Control</Text>
          <Text style={styles.bannerDesc}>
            Every visual variable of the main app is controlled here. Change colors, fonts, radius, spacing — all reflect instantly without an app update.
          </Text>
        </View>

        {/* Preview Bar */}
        <View style={[styles.previewBar, { backgroundColor: theme.colorPrimary }]}>
          <View style={[styles.previewAccent, { backgroundColor: theme.colorAccent }]} />
          <Text style={[styles.previewText, { color: '#FFFFFF' }]}>Live Preview</Text>
          <View style={[styles.previewBtn, {
            backgroundColor: theme.colorAccent,
            borderRadius: parseInt(theme.radiusFull),
          }]}>
            <Text style={styles.previewBtnText}>Button</Text>
          </View>
          <View style={[styles.previewCard, {
            backgroundColor: theme.colorSurface,
            borderRadius: parseInt(theme.radiusMD),
          }]}>
            <Text style={[styles.previewCardText, { color: theme.colorTextPrimary, fontSize: parseInt(theme.fontSizeMD) }]}>
              Card
            </Text>
          </View>
        </View>

        {/* Pending indicator */}
        {Object.keys(pendingChanges).length > 0 && (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingText}>
              ● {Object.keys(pendingChanges).length} unsaved change{Object.keys(pendingChanges).length > 1 ? 's' : ''}
            </Text>
          </View>
        )}

        {/* Theme Groups */}
        {THEME_GROUPS.map((group, gi) => (
          <View key={gi} style={styles.group}>
            <Text style={styles.groupTitle}>{group.group}</Text>
            {group.fields.map((field, fi) => (
              <View key={fi} style={[
                styles.fieldRow,
                fi === group.fields.length - 1 && styles.fieldRowLast,
              ]}>
                <View style={styles.fieldInfo}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <Text style={styles.fieldDesc}>{field.desc}</Text>
                </View>
                <View style={styles.inputWrapper}>
                  {group.type === 'color' && (
                    <View style={[styles.colorDot, { backgroundColor: theme[field.key] }]} />
                  )}
                  <TextInput
                    style={styles.input}
                    value={String(theme[field.key])}
                    onChangeText={(val) => handleChange(field.key, val)}
                    placeholder={String(DEFAULT_THEME[field.key])}
                    placeholderTextColor="#CCCCCC"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>
            ))}
          </View>
        ))}

        <TouchableOpacity style={styles.resetBtn} onPress={resetTheme}>
          <Text style={styles.resetBtnText}>Reset to Default Theme</Text>
        </TouchableOpacity>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Sticky Save */}
      <View style={styles.saveContainer}>
        <TouchableOpacity
          style={[styles.saveBtn, Object.keys(pendingChanges).length === 0 && styles.saveBtnDisabled]}
          onPress={saveTheme}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#FFFFFF" />
            : <Text style={styles.saveBtnText}>
                {Object.keys(pendingChanges).length > 0
                  ? `💾 Save ${Object.keys(pendingChanges).length} Changes`
                  : '✅ All Saved'}
              </Text>
          }
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#F0F0F5' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#888', fontSize: 14 },
  container: { flex: 1 },
  banner: {
    margin: 16,
    backgroundColor: '#1A1A2E',
    borderRadius: 14,
    padding: 16,
  },
  bannerTitle: { color: '#FFF', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  bannerDesc: { color: '#AAA', fontSize: 13, lineHeight: 18 },
  previewBar: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  previewAccent: { width: 4, height: 40, borderRadius: 2 },
  previewText: { flex: 1, fontWeight: '600', fontSize: 14 },
  previewBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  previewBtnText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  previewCard: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  previewCardText: { fontWeight: '500' },
  pendingBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#FF9F1C20',
    borderRadius: 8,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#FF9F1C',
  },
  pendingText: { color: '#FF9F1C', fontSize: 13, fontWeight: '600' },
  group: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#FFF',
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A1A2E',
    backgroundColor: '#F8F8F8',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    letterSpacing: 0.5,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  fieldRowLast: { borderBottomWidth: 0 },
  fieldInfo: { flex: 1, paddingRight: 8 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 2 },
  fieldDesc: { fontSize: 12, color: '#888' },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EEE',
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    color: '#1A1A2E',
    width: 110,
    fontFamily: 'monospace',
  },
  resetBtn: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD',
    alignItems: 'center',
  },
  resetBtnText: { color: '#888', fontSize: 14 },
  saveContainer: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    padding: 16,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  saveBtn: {
    backgroundColor: '#E94560',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnDisabled: { backgroundColor: '#CCC' },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});