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
  Platform,
} from 'react-native';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import AdminAuthModal from '../../components/AdminAuthModal';

// ─── Default Config ───────────────────────────────────────────────────────────
const DEFAULT_CONFIG = {
  archiveAllowed:          true,
  emojiModeAllowed:        true,
  instagramSyncAllowed:    false,   // Phase 2 — off at launch
  antiCopyProtection:      true,
  verificationBadgeDisplay: true,
};

// ─── Accent colour used across this screen ────────────────────────────────────
const ACCENT = '#A78BFA';

// ─── Small helper: labelled toggle card ──────────────────────────────────────
function ToggleCard({ icon, label, subtitle, tag, tagColor, value, onChange, disabled }) {
  return (
    <View style={[styles.card, disabled && styles.cardDisabled]}>
      <View style={styles.cardLeft}>
        <View style={styles.iconWrap}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.labelRow}>
            <Text style={[styles.cardLabel, disabled && styles.textMuted]}>{label}</Text>
            {!!tag && (
              <View style={[styles.tag, { backgroundColor: tagColor + '22', borderColor: tagColor + '55' }]}>
                <Text style={[styles.tagText, { color: tagColor }]}>{tag}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.cardSub, disabled && styles.textMuted]}>{subtitle}</Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={disabled ? undefined : onChange}
        trackColor={{ false: '#1E1E2E', true: ACCENT + '55' }}
        thumbColor={value && !disabled ? ACCENT : '#3A3A4A'}
        ios_backgroundColor="#1E1E2E"
        disabled={disabled}
      />
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ProfileVisibilityConfig() {
  const [config, setConfig]       = useState(DEFAULT_CONFIG);
  const [saved,  setSaved]        = useState(DEFAULT_CONFIG);
  const [loading, setLoading]     = useState(true);
  const [saving,  setSaving]      = useState(false);
  const [authVisible, setAuthVisible] = useState(false);

  const hasPending = JSON.stringify(config) !== JSON.stringify(saved);

  // ── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'profileVisibility'));
        if (snap.exists()) {
          const merged = { ...DEFAULT_CONFIG, ...snap.data() };
          setConfig(merged);
          setSaved(merged);
        }
      } catch (e) {
        Alert.alert('Load Error', e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const set = (key, value) => setConfig(prev => ({ ...prev, [key]: value }));

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSavePress = () => {
    if (!hasPending) return;
    setAuthVisible(true);
  };

  const handleAuthSuccess = async (role) => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'profileVisibility'), {
        ...config,
        updatedBy:      role.id,
        updatedByLabel: role.label,
        updatedAt:      new Date().toISOString(),
      });
      setSaved({ ...config });
      Alert.alert('Saved ✓', 'Profile visibility settings updated.');
    } catch (e) {
      Alert.alert('Save Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={styles.loadingText}>Loading config…</Text>
      </View>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerIconWrap}>
          <Text style={styles.headerIcon}>👁</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Profile Visibility</Text>
          <Text style={styles.headerSub}>Control what users can do with and around their profile</Text>
        </View>
      </View>

      {/* ── Pending banner ── */}
      {hasPending && (
        <View style={styles.pendingBanner}>
          <Text style={styles.pendingText}>● You have unsaved changes</Text>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {/* ══ Section: Privacy & Control ══ */}
        <Text style={styles.sectionLabel}>PRIVACY &amp; CONTROL</Text>

        <ToggleCard
          icon="🗄️"
          label="Archive Mode"
          subtitle="Users can archive their profile temporarily — goes invisible without deleting. Pauses all matches and chats."
          value={config.archiveAllowed}
          onChange={v => set('archiveAllowed', v)}
        />

        <ToggleCard
          icon="😶"
          label="Emoji Mode"
          subtitle="Users can replace their photos with a single emoji for anonymous discovery. Matches reveal photo only after mutual interest."
          tag="STAR FEATURE"
          tagColor="#F7A45A"
          value={config.emojiModeAllowed}
          onChange={v => set('emojiModeAllowed', v)}
        />

        <ToggleCard
          icon="🔒"
          label="Anti-Copy Protection"
          subtitle="Perceptual hash comparison detects duplicate profile photos. Video verification triggered on collision — first to verify keeps the image."
          tag="SECURITY"
          tagColor="#4FC6A4"
          value={config.antiCopyProtection}
          onChange={v => set('antiCopyProtection', v)}
        />

        {/* ══ Section: Badges & Identity ══ */}
        <Text style={[styles.sectionLabel, { marginTop: 8 }]}>BADGES &amp; IDENTITY</Text>

        <ToggleCard
          icon="✅"
          label="Verification Badge"
          subtitle="Show a verification checkmark on profiles that have completed video or ID verification. Visible to all users on the swipe and profile view."
          value={config.verificationBadgeDisplay}
          onChange={v => set('verificationBadgeDisplay', v)}
        />

        {/* ══ Section: Integrations ══ */}
        <Text style={[styles.sectionLabel, { marginTop: 8 }]}>INTEGRATIONS</Text>

        <ToggleCard
          icon="📸"
          label="Instagram Sync"
          subtitle="Allow users to link their Instagram and pull recent photos into their profile. Only approved photos are shown — no stories or captions."
          tag="PHASE 2"
          tagColor="#7C6AF7"
          value={config.instagramSyncAllowed}
          onChange={v => set('instagramSyncAllowed', v)}
          disabled={false}
        />

        {/* ── Phase 2 note ── */}
        <View style={styles.noteBox}>
          <Text style={styles.noteIcon}>💡</Text>
          <Text style={styles.noteText}>
            Instagram Sync is a Phase 2 feature. You can toggle it on now — it will silently no-op in the app until the integration is shipped.
          </Text>
        </View>

        {/* ── Active state summary ── */}
        <View style={styles.summaryBox}>
          <Text style={styles.summaryTitle}>Active Settings</Text>
          {[
            { key: 'archiveAllowed',          label: 'Archive Mode' },
            { key: 'emojiModeAllowed',         label: 'Emoji Mode' },
            { key: 'antiCopyProtection',       label: 'Anti-Copy Protection' },
            { key: 'verificationBadgeDisplay', label: 'Verification Badge' },
            { key: 'instagramSyncAllowed',     label: 'Instagram Sync' },
          ].map(item => (
            <View key={item.key} style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{item.label}</Text>
              <View style={[
                styles.statusDot,
                { backgroundColor: config[item.key] ? '#4FC6A4' : '#444' },
              ]} />
              <Text style={[
                styles.statusText,
                { color: config[item.key] ? '#4FC6A4' : '#555' },
              ]}>
                {config[item.key] ? 'ON' : 'OFF'}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* ── Sticky Save Bar ── */}
      <View style={styles.stickyBar}>
        <TouchableOpacity
          style={[styles.saveBtn, (!hasPending || saving) && styles.saveBtnDisabled]}
          onPress={handleSavePress}
          disabled={!hasPending || saving}
          activeOpacity={0.8}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : (
              <Text style={styles.saveBtnText}>
                {hasPending ? '💾  Save Changes' : 'No Pending Changes'}
              </Text>
            )
          }
        </TouchableOpacity>
      </View>

      {/* ── Admin Auth Modal (shared component) ── */}
      <AdminAuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
        onSuccess={(role) => {
          setAuthVisible(false);
          handleAuthSuccess(role);
        }}
      />

    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root:            { flex: 1, backgroundColor: '#0A0A12' },
  center:          { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0A12' },
  loadingText:     { color: '#666', marginTop: 12, fontSize: 14 },

  // Header
  header: {
    flexDirection:    'row',
    alignItems:       'center',
    paddingHorizontal: 20,
    paddingTop:       Platform.OS === 'android' ? 52 : 60,
    paddingBottom:    18,
    gap:              14,
    backgroundColor:  '#0A0A12',
    borderBottomWidth: 1,
    borderBottomColor: '#16162A',
  },
  headerIconWrap:  { width: 44, height: 44, borderRadius: 12, backgroundColor: ACCENT + '22', justifyContent: 'center', alignItems: 'center' },
  headerIcon:      { fontSize: 22 },
  headerTitle:     { fontSize: 20, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.2 },
  headerSub:       { fontSize: 12, color: '#555', marginTop: 2, lineHeight: 17 },

  // Pending
  pendingBanner:   { backgroundColor: '#F7A45A11', borderBottomWidth: 1, borderBottomColor: '#F7A45A33', paddingHorizontal: 20, paddingVertical: 8 },
  pendingText:     { color: '#F7A45A', fontSize: 12, fontWeight: '600' },

  // Scroll
  scroll:          { flex: 1 },
  scrollContent:   { paddingHorizontal: 16, paddingTop: 22 },

  // Section label
  sectionLabel: {
    fontSize:      10,
    fontWeight:    '700',
    letterSpacing: 1.6,
    color:         '#444',
    marginBottom:  10,
    marginLeft:    4,
  },

  // Card
  card: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: '#111120',
    borderRadius:    14,
    padding:         16,
    marginBottom:    10,
    borderWidth:     1,
    borderColor:     '#1E1E30',
    gap:             12,
  },
  cardDisabled:    { opacity: 0.5 },
  cardLeft:        { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconWrap:        { width: 36, height: 36, borderRadius: 10, backgroundColor: '#1A1A2E', justifyContent: 'center', alignItems: 'center', marginTop: 1 },
  icon:            { fontSize: 18 },
  labelRow:        { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 },
  cardLabel:       { fontSize: 15, fontWeight: '600', color: '#E8E8F0' },
  cardSub:         { fontSize: 12, color: '#555', lineHeight: 18, paddingRight: 8 },
  textMuted:       { color: '#3A3A4A' },

  // Tag badge
  tag:             { borderWidth: 1, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 },
  tagText:         { fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },

  // Note box
  noteBox: {
    flexDirection:   'row',
    backgroundColor: '#7C6AF711',
    borderWidth:     1,
    borderColor:     '#7C6AF733',
    borderRadius:    12,
    padding:         14,
    marginBottom:    16,
    gap:             10,
    alignItems:      'flex-start',
  },
  noteIcon:        { fontSize: 16, marginTop: 1 },
  noteText:        { flex: 1, fontSize: 12, color: '#9988CC', lineHeight: 18 },

  // Summary box
  summaryBox: {
    backgroundColor: '#111120',
    borderRadius:    14,
    padding:         16,
    borderWidth:     1,
    borderColor:     '#1E1E30',
    marginBottom:    8,
  },
  summaryTitle:    { fontSize: 11, fontWeight: '700', color: '#444', letterSpacing: 1.2, marginBottom: 14 },
  summaryRow:      { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#16162A' },
  summaryLabel:    { flex: 1, fontSize: 13, color: '#888' },
  statusDot:       { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  statusText:      { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, width: 28 },

  // Sticky bar
  stickyBar: {
    padding:          16,
    paddingBottom:    Platform.OS === 'ios' ? 34 : 16,
    backgroundColor:  '#0A0A12',
    borderTopWidth:   1,
    borderTopColor:   '#16162A',
  },
  saveBtn:         { backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  saveBtnDisabled: { backgroundColor: '#1A1A2A' },
  saveBtnText:     { color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
});