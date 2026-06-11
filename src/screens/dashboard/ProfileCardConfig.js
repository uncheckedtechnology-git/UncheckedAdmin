// src/screens/dashboard/ProfileCardConfig.js
// Saves to: config/profileCardConfig

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import AdminAuthModal from '../../components/AdminAuthModal';

// ─── Default Config ───────────────────────────────────────────────────────────
const DEFAULT_FIELDS = [
  {
    id: 'name',
    label: 'Name',
    description: 'First name shown on the card',
    visible: true,
    canHide: false, // always shown
  },
  {
    id: 'age',
    label: 'Age',
    description: 'Calculated from date of birth',
    visible: true,
    canHide: false,
  },
  {
    id: 'intentions',
    label: 'Intentions',
    description: 'What they are looking for (e.g. long-term, friendship)',
    visible: true,
    canHide: true,
  },
  {
    id: 'vibe',
    label: 'Vibe Topics',
    description: 'Selected vibe tags (e.g. coffee lover, night owl)',
    visible: true,
    canHide: true,
  },
  {
    id: 'selfConcerns',
    label: 'Self Concerns',
    description: 'Things they have shared about themselves',
    visible: true,
    canHide: true,
  },
  {
    id: 'okayWith',
    label: 'Okay With',
    description: 'What they are comfortable with in a partner',
    visible: true,
    canHide: true,
  },
  {
    id: 'height',
    label: 'Height',
    description: 'Shown as a small badge on the card',
    visible: true,
    canHide: true,
  },
  {
    id: 'habits',
    label: 'Habits',
    description: 'Drinking, smoking, workout frequency etc.',
    visible: true,
    canHide: true,
  },
  {
    id: 'audioIntro',
    label: 'Audio Intro',
    description: 'Play button shown if user has recorded one',
    visible: true,
    canHide: true,
  },
  {
    id: 'prompts',
    label: 'Profile Prompts',
    description: 'Up to 3 prompts with answers shown on card',
    visible: true,
    canHide: true,
  },
];

const DEFAULT_CONFIG = {
  fields: DEFAULT_FIELDS,
  maxPhotos: 3,
  shuffleContent: false,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SectionHeader = ({ title, subtitle }) => (
  <View style={s.sectionHeader}>
    <Text style={s.sectionTitle}>{title}</Text>
    {subtitle ? <Text style={s.sectionSubtitle}>{subtitle}</Text> : null}
  </View>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ProfileCardConfig() {
  const [config, setConfig]       = useState(DEFAULT_CONFIG);
  const [original, setOriginal]   = useState(null);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [hasPending, setHasPending] = useState(false);
  const [authVisible, setAuthVisible] = useState(false);

  // ── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'profileCardConfig'));
        if (snap.exists()) {
          // Merge saved fields with defaults so new fields added later always appear
          const saved = snap.data();
          const mergedFields = DEFAULT_FIELDS.map(def => {
            const savedField = (saved.fields || []).find(f => f.id === def.id);
            return savedField ? { ...def, visible: savedField.visible } : def;
          });
          const merged = {
            ...DEFAULT_CONFIG,
            ...saved,
            fields: mergedFields,
          };
          setConfig(merged);
          setOriginal(merged);
        } else {
          setOriginal(DEFAULT_CONFIG);
        }
      } catch (e) {
        Alert.alert('Load Error', e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // ── Pending detection ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!original) return;
    setHasPending(JSON.stringify(config) !== JSON.stringify(original));
  }, [config, original]);

  // ── Field toggle ──────────────────────────────────────────────────────────
  const toggleField = (id) => {
    setConfig(prev => ({
      ...prev,
      fields: prev.fields.map(f =>
        f.id === id && f.canHide ? { ...f, visible: !f.visible } : f
      ),
    }));
  };

  const updateTop = (key, value) => setConfig(prev => ({ ...prev, [key]: value }));

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async (role) => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'profileCardConfig'), {
        ...config,
        updatedBy:      role.id,
        updatedByLabel: role.label,
        updatedAt:      new Date().toISOString(),
      });
      setOriginal({ ...config });
      setHasPending(false);
      Alert.alert('Saved ✓', 'Profile card config saved successfully.');
    } catch (e) {
      Alert.alert('Save Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={s.centered}>
        <ActivityIndicator size="large" color="#E91E8C" />
        <Text style={s.loadingText}>Loading config…</Text>
      </View>
    );
  }

  const visibleCount = config.fields.filter(f => f.visible).length;

  return (
    <View style={s.container}>

      {/* Pending banner */}
      {hasPending && (
        <View style={s.pendingBanner}>
          <Text style={s.pendingText}>● Unsaved changes</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={s.scroll}>

        {/* ── Live preview pill row ── */}
        <View style={s.previewRow}>
          <View style={s.previewPill}>
            <Text style={s.previewPillText}>
              {visibleCount} / {config.fields.length} fields visible
            </Text>
          </View>
          <View style={s.previewPill}>
            <Text style={s.previewPillText}>
              Max {config.maxPhotos} photo{config.maxPhotos !== 1 ? 's' : ''}
            </Text>
          </View>
          <View style={[s.previewPill, config.shuffleContent && s.previewPillActive]}>
            <Text style={[s.previewPillText, config.shuffleContent && s.previewPillTextActive]}>
              {config.shuffleContent ? 'Shuffle ON' : 'Shuffle OFF'}
            </Text>
          </View>
        </View>

        {/* ── Card Fields ── */}
        <SectionHeader
          title="Card Fields"
          subtitle="Control which fields are visible on the swipe card. Name and Age are always shown."
        />

        {config.fields.map((field, index) => (
          <View key={field.id} style={[s.fieldCard, !field.visible && s.fieldCardHidden]}>
            {/* Left: drag handle indicator + info */}
            <View style={s.fieldCardLeft}>
              <View style={s.indexBadge}>
                <Text style={s.indexBadgeText}>{index + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.fieldName, !field.visible && s.fieldNameHidden]}>
                  {field.label}
                </Text>
                <Text style={s.fieldDesc}>{field.description}</Text>
              </View>
            </View>

            {/* Right: toggle or lock */}
            {field.canHide ? (
              <Switch
                value={field.visible}
                onValueChange={() => toggleField(field.id)}
                trackColor={{ false: '#E0E0E0', true: '#E91E8C' }}
                thumbColor="#fff"
              />
            ) : (
              <View style={s.lockedBadge}>
                <Text style={s.lockedBadgeText}>Always on</Text>
              </View>
            )}
          </View>
        ))}

        {/* ── Photos ── */}
        <SectionHeader
          title="Photo Display"
          subtitle="Maximum number of photos shown while swiping."
        />

        <View style={s.photoRow}>
          {[1, 2, 3, 4, 5, 6].map(n => (
            <TouchableOpacity
              key={n}
              style={[s.photoOption, config.maxPhotos === n && s.photoOptionSelected]}
              onPress={() => updateTop('maxPhotos', n)}
            >
              <Text style={[s.photoOptionText, config.maxPhotos === n && s.photoOptionTextSelected]}>
                {n}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={s.photoHint}>
          Recommended: 3–4. More photos = longer card scroll, less swipes per session.
        </Text>

        {/* ── Shuffle ── */}
        <SectionHeader
          title="Content Order"
          subtitle="Shuffle randomises the order of prompts, vibe, concerns etc. on every view."
        />

        <View style={s.toggleCard}>
          <View style={{ flex: 1 }}>
            <Text style={s.toggleCardLabel}>Shuffle card content</Text>
            <Text style={s.toggleCardDesc}>
              When ON, each viewer sees fields in a different order — keeps cards feeling fresh.
            </Text>
          </View>
          <Switch
            value={config.shuffleContent}
            onValueChange={v => updateTop('shuffleContent', v)}
            trackColor={{ false: '#E0E0E0', true: '#E91E8C' }}
            thumbColor="#fff"
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── Sticky Save ── */}
      <View style={s.stickyFooter}>
        <TouchableOpacity
          style={[s.saveBtn, (!hasPending || saving) && s.saveBtnDisabled]}
          onPress={() => setAuthVisible(true)}
          disabled={!hasPending || saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.saveBtnText}>{hasPending ? 'Save Changes' : 'No Changes'}</Text>
          }
        </TouchableOpacity>
      </View>

      {/* ── Admin Auth Modal ── */}
      <AdminAuthModal
        visible={authVisible}
        onCancel={() => setAuthVisible(false)}
        onSuccess={(role) => {
          setAuthVisible(false);
          handleSave(role);
        }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#F7F8FA' },
  centered:    { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#999', fontSize: 14 },

  pendingBanner: {
    backgroundColor: '#FFF3CD',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#FFD700',
  },
  pendingText: { color: '#856404', fontSize: 13, fontWeight: '600' },

  scroll: { padding: 16 },

  // Preview pills
  previewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
    marginTop: 4,
  },
  previewPill: {
    backgroundColor: '#F0F0F5',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  previewPillActive:     { backgroundColor: '#FFF0F8', borderWidth: 1, borderColor: '#FFCCE8' },
  previewPillText:       { fontSize: 12, color: '#666', fontWeight: '600' },
  previewPillTextActive: { color: '#E91E8C' },

  // Section
  sectionHeader: {
    marginTop: 24,
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  sectionTitle:    { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  sectionSubtitle: { fontSize: 12, color: '#999', marginTop: 3, lineHeight: 17 },

  // Field card
  fieldCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  fieldCardHidden: { opacity: 0.45 },
  fieldCardLeft:   { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 12 },

  indexBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  indexBadgeText: { fontSize: 12, fontWeight: '700', color: '#999' },

  fieldName:       { fontSize: 14, fontWeight: '700', color: '#1A1A2E', marginBottom: 2 },
  fieldNameHidden: { color: '#BBBBBB' },
  fieldDesc:       { fontSize: 12, color: '#AAA', lineHeight: 16 },

  lockedBadge: {
    backgroundColor: '#F5F5F5',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  lockedBadgeText: { fontSize: 11, color: '#BBBBBB', fontWeight: '600' },

  // Photo selector
  photoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  photoOption: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  photoOptionSelected: {
    borderColor: '#E91E8C',
    backgroundColor: '#FFF0F8',
  },
  photoOptionText:         { fontSize: 15, fontWeight: '700', color: '#999' },
  photoOptionTextSelected: { color: '#E91E8C' },
  photoHint: { fontSize: 12, color: '#AAA', marginBottom: 4, lineHeight: 17 },

  // Shuffle toggle card
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  toggleCardLabel: { fontSize: 14, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  toggleCardDesc:  { fontSize: 12, color: '#AAA', lineHeight: 17, paddingRight: 12 },

  // Footer
  stickyFooter: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#EFEFEF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 8,
  },
  saveBtn: {
    backgroundColor: '#E91E8C',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnDisabled: { backgroundColor: '#CCC' },
  saveBtnText:     { color: '#fff', fontSize: 16, fontWeight: '700' },
});