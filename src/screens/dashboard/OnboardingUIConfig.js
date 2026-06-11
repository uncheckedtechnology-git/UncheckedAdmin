import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

// ─── Admin Auth ───────────────────────────────────────────────────────────────
const ADMIN_ROLES = [
  { id: 'admin',   label: 'Admin (You)',  password: 'admin123'   },
  { id: 'intern1', label: 'Intern 1',     password: 'intern1pass' },
  { id: 'intern2', label: 'Intern 2',     password: 'intern2pass' },
  { id: 'intern3', label: 'Intern 3',     password: 'intern3pass' },
];

// ─── Default Config ───────────────────────────────────────────────────────────
const DEFAULT_CONFIG = {
  // Contact field
  contactMode: 'both',           // 'email' | 'phone' | 'both'

  // DOB input
  dobFormat: 'DD/MM/YYYY',       // 'DD/MM/YYYY' | 'calendar' | 'ageSlider'

  // Stage name
  showStageName: false,

  // Gender options style
  genderStyle: 'simple',         // 'simple' | 'expanded'

  // Concern / Vibe screens UI
  concernVibeUI: 'bubble',       // 'bubble' | 'list'
  showSearchOnConcernVibe: true,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SECTION_COLORS = {
  contact:   '#7C6AF7',
  dob:       '#F75A9E',
  profile:   '#F7A45A',
  gender:    '#4FC6A4',
  concerns:  '#5A9EF7',
};

export default function OnboardingUIConfig() {
  const [config, setConfig]         = useState(DEFAULT_CONFIG);
  const [saved, setSaved]           = useState(DEFAULT_CONFIG);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [authVisible, setAuthVisible] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError]   = useState('');

  const hasPending = JSON.stringify(config) !== JSON.stringify(saved);

  // ── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'onboardingUIConfig'));
        if (snap.exists()) {
          const data = { ...DEFAULT_CONFIG, ...snap.data() };
          setConfig(data);
          setSaved(data);
        }
      } catch (e) {
        Alert.alert('Load Error', e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ── Save flow ─────────────────────────────────────────────────────────────
  const handleSavePress = () => {
    if (!hasPending) return;
    setSelectedRole(null);
    setPasswordInput('');
    setAuthError('');
    setAuthVisible(true);
  };

  const handleAuthConfirm = async () => {
    const role = ADMIN_ROLES.find(r => r.id === selectedRole);
    if (!role) { setAuthError('Select a role first.'); return; }
    if (passwordInput !== role.password) { setAuthError('Wrong password.'); return; }

    setAuthVisible(false);
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'onboardingUIConfig'), {
        ...config,
        updatedBy: role.id,
        updatedByLabel: role.label,
        updatedAt: new Date().toISOString(),
      });
      setSaved({ ...config });
      Alert.alert('Saved ✓', 'Onboarding UI config updated.');
    } catch (e) {
      Alert.alert('Save Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const set = (key, value) => setConfig(prev => ({ ...prev, [key]: value }));

  // ── Render helpers ────────────────────────────────────────────────────────
  const SectionHeader = ({ label, color }) => (
    <View style={[styles.sectionHeader, { borderLeftColor: color }]}>
      <Text style={[styles.sectionHeaderText, { color }]}>{label}</Text>
    </View>
  );

  const OptionPill = ({ label, active, onPress, color }) => (
    <TouchableOpacity
      style={[styles.pill, active && { backgroundColor: color, borderColor: color }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  const ToggleRow = ({ label, subtitle, value, onChange, color }) => (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {!!subtitle && <Text style={styles.toggleSub}>{subtitle}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#2A2A3A', true: color + '66' }}
        thumbColor={value ? color : '#555'}
        ios_backgroundColor="#2A2A3A"
      />
    </View>
  );

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#7C6AF7" />
        <Text style={styles.loadingText}>Loading config…</Text>
      </View>
    );
  }

  // ── Main UI ───────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Onboarding UI Config</Text>
        <Text style={styles.headerSub}>Controls what fields and layouts appear during sign-up</Text>
        {hasPending && (
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingText}>● Unsaved changes</Text>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {/* ══ 1. CONTACT FIELD ══ */}
        <SectionHeader label="Contact Field" color={SECTION_COLORS.contact} />
        <View style={styles.card}>
          <Text style={styles.cardLabel}>What to collect during sign-up</Text>
          <Text style={styles.cardSub}>Controls which contact input is shown on the first screen.</Text>
          <View style={styles.pillRow}>
            <OptionPill label="Email Only"  active={config.contactMode === 'email'} color={SECTION_COLORS.contact} onPress={() => set('contactMode', 'email')} />
            <OptionPill label="Phone Only"  active={config.contactMode === 'phone'} color={SECTION_COLORS.contact} onPress={() => set('contactMode', 'phone')} />
            <OptionPill label="Both"        active={config.contactMode === 'both'}  color={SECTION_COLORS.contact} onPress={() => set('contactMode', 'both')} />
          </View>
          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>Preview</Text>
            <Text style={styles.previewValue}>
              {config.contactMode === 'email'  && '📧  Email address field only'}
              {config.contactMode === 'phone'  && '📱  Phone number field only'}
              {config.contactMode === 'both'   && '📧 + 📱  Both fields shown with tab switcher'}
            </Text>
          </View>
        </View>

        {/* ══ 2. DOB FORMAT ══ */}
        <SectionHeader label="Date of Birth Input" color={SECTION_COLORS.dob} />
        <View style={styles.card}>
          <Text style={styles.cardLabel}>How users enter their date of birth</Text>
          <Text style={styles.cardSub}>Affects age gate logic and UI complexity.</Text>
          <View style={styles.pillRow}>
            <OptionPill label="DD/MM/YYYY"  active={config.dobFormat === 'DD/MM/YYYY'} color={SECTION_COLORS.dob} onPress={() => set('dobFormat', 'DD/MM/YYYY')} />
            <OptionPill label="Calendar"    active={config.dobFormat === 'calendar'}    color={SECTION_COLORS.dob} onPress={() => set('dobFormat', 'calendar')} />
            <OptionPill label="Age Slider"  active={config.dobFormat === 'ageSlider'}   color={SECTION_COLORS.dob} onPress={() => set('dobFormat', 'ageSlider')} />
          </View>
          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>Preview</Text>
            <Text style={styles.previewValue}>
              {config.dobFormat === 'DD/MM/YYYY' && '🗓  Three text inputs: Day / Month / Year'}
              {config.dobFormat === 'calendar'   && '📅  Native date-picker calendar sheet'}
              {config.dobFormat === 'ageSlider'  && '🎚  Horizontal slider — shows age, not full DOB'}
            </Text>
          </View>
          {config.dobFormat === 'ageSlider' && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                ⚠️  Age slider stores approximate age only. Age-gate enforcement will be less precise. Consider DD/MM/YYYY for stricter verification.
              </Text>
            </View>
          )}
        </View>

        {/* ══ 3. PROFILE FIELDS ══ */}
        <SectionHeader label="Profile Fields" color={SECTION_COLORS.profile} />
        <View style={styles.card}>
          <ToggleRow
            label="Show Stage Name Field"
            subtitle="Lets users set a display name separate from their legal name."
            value={config.showStageName}
            onChange={v => set('showStageName', v)}
            color={SECTION_COLORS.profile}
          />
        </View>

        {/* ══ 4. GENDER OPTIONS ══ */}
        <SectionHeader label="Gender Options" color={SECTION_COLORS.gender} />
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Gender selection style</Text>
          <Text style={styles.cardSub}>Controls how many options appear on the gender screen.</Text>
          <View style={styles.pillRow}>
            <OptionPill
              label="Simple (M / F / Other)"
              active={config.genderStyle === 'simple'}
              color={SECTION_COLORS.gender}
              onPress={() => set('genderStyle', 'simple')}
            />
            <OptionPill
              label="Expanded LGBTQIA+"
              active={config.genderStyle === 'expanded'}
              color={SECTION_COLORS.gender}
              onPress={() => set('genderStyle', 'expanded')}
            />
          </View>
          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>Preview</Text>
            <Text style={styles.previewValue}>
              {config.genderStyle === 'simple'
                ? '👤  3 options: Man · Woman · Non-binary / Other'
                : '🏳️‍🌈  Full list: Man, Woman, Non-binary, Genderfluid, Genderqueer, Agender, Two-Spirit, Other'}
            </Text>
          </View>
        </View>

        {/* ══ 5. CONCERNS / VIBE SCREENS ══ */}
        <SectionHeader label="Concerns & Vibe Screens" color={SECTION_COLORS.concerns} />
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Selection UI style</Text>
          <Text style={styles.cardSub}>How options are displayed on the Concerns and Vibe screens.</Text>
          <View style={styles.pillRow}>
            <OptionPill
              label="Bubble UI"
              active={config.concernVibeUI === 'bubble'}
              color={SECTION_COLORS.concerns}
              onPress={() => set('concernVibeUI', 'bubble')}
            />
            <OptionPill
              label="List UI"
              active={config.concernVibeUI === 'list'}
              color={SECTION_COLORS.concerns}
              onPress={() => set('concernVibeUI', 'list')}
            />
          </View>
          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>Preview</Text>
            <Text style={styles.previewValue}>
              {config.concernVibeUI === 'bubble'
                ? '⬭  Rounded pill chips arranged in a wrapping grid'
                : '☰  Full-width rows with checkboxes, scrollable list'}
            </Text>
          </View>

          <View style={[styles.divider, { marginTop: 18 }]} />

          <ToggleRow
            label="Show Search Bar"
            subtitle="Adds a search/filter input above the list on Concerns & Vibe screens."
            value={config.showSearchOnConcernVibe}
            onChange={v => set('showSearchOnConcernVibe', v)}
            color={SECTION_COLORS.concerns}
          />
        </View>

        {/* ── bottom padding for sticky button ── */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── Sticky Save Button ── */}
      <View style={styles.stickyBar}>
        <TouchableOpacity
          style={[styles.saveBtn, !hasPending && styles.saveBtnDisabled]}
          onPress={handleSavePress}
          disabled={!hasPending || saving}
          activeOpacity={0.8}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>{hasPending ? 'Save Changes' : 'No Pending Changes'}</Text>
          }
        </TouchableOpacity>
      </View>

      {/* ══ Admin Auth Modal ══ */}
      <Modal transparent visible={authVisible} animationType="fade" onRequestClose={() => setAuthVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Admin Authorisation</Text>
            <Text style={styles.modalSub}>Select your role and enter your password to save.</Text>

            {/* Role selector */}
            <View style={styles.roleList}>
              {ADMIN_ROLES.map(role => (
                <TouchableOpacity
                  key={role.id}
                  style={[styles.roleRow, selectedRole === role.id && styles.roleRowActive]}
                  onPress={() => { setSelectedRole(role.id); setPasswordInput(''); setAuthError(''); }}
                >
                  <View style={[styles.roleRadio, selectedRole === role.id && styles.roleRadioActive]} />
                  <Text style={[styles.roleLabel, selectedRole === role.id && styles.roleLabelActive]}>
                    {role.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Password input */}
            {selectedRole && (
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter password"
                placeholderTextColor="#666"
                secureTextEntry
                value={passwordInput}
                onChangeText={t => { setPasswordInput(t); setAuthError(''); }}
              />
            )}

            {!!authError && <Text style={styles.authError}>{authError}</Text>}

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setAuthVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={handleAuthConfirm}>
                <Text style={styles.modalConfirmText}>Confirm & Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root:             { flex: 1, backgroundColor: '#0D0D14' },
  center:           { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0D0D14' },
  loadingText:      { color: '#888', marginTop: 12, fontSize: 14 },

  // Header
  header:           { paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? 52 : 60, paddingBottom: 18, backgroundColor: '#0D0D14', borderBottomWidth: 1, borderBottomColor: '#1E1E2E' },
  headerTitle:      { fontSize: 22, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.3 },
  headerSub:        { fontSize: 13, color: '#666', marginTop: 4 },
  pendingBadge:     { marginTop: 10, alignSelf: 'flex-start', backgroundColor: '#F7A45A22', borderWidth: 1, borderColor: '#F7A45A55', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 },
  pendingText:      { color: '#F7A45A', fontSize: 12, fontWeight: '600' },

  // Scroll
  scroll:           { flex: 1 },
  scrollContent:    { paddingHorizontal: 16, paddingTop: 20 },

  // Section header
  sectionHeader:    { borderLeftWidth: 3, paddingLeft: 10, marginBottom: 10, marginTop: 8 },
  sectionHeaderText:{ fontSize: 11, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },

  // Card
  card:             { backgroundColor: '#13131F', borderRadius: 14, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#1E1E2E' },
  cardLabel:        { fontSize: 15, fontWeight: '600', color: '#EAEAEA', marginBottom: 4 },
  cardSub:          { fontSize: 12, color: '#555', marginBottom: 16, lineHeight: 18 },

  // Pills
  pillRow:          { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill:             { borderWidth: 1.5, borderColor: '#2A2A3A', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  pillText:         { color: '#777', fontSize: 13, fontWeight: '500' },
  pillTextActive:   { color: '#fff', fontWeight: '700' },

  // Preview box
  previewBox:       { backgroundColor: '#0D0D14', borderRadius: 10, padding: 12, marginTop: 14, borderWidth: 1, borderColor: '#1E1E2E' },
  previewLabel:     { fontSize: 10, color: '#444', fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  previewValue:     { fontSize: 13, color: '#AAAACC', lineHeight: 20 },

  // Warning
  warningBox:       { backgroundColor: '#F7A45A11', borderRadius: 8, padding: 10, marginTop: 12, borderWidth: 1, borderColor: '#F7A45A33' },
  warningText:      { fontSize: 12, color: '#F7A45A', lineHeight: 18 },

  // Toggle row
  toggleRow:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  toggleLabel:      { fontSize: 15, fontWeight: '600', color: '#EAEAEA', marginBottom: 2 },
  toggleSub:        { fontSize: 12, color: '#555', lineHeight: 17, paddingRight: 12 },

  // Divider
  divider:          { height: 1, backgroundColor: '#1E1E2E', marginBottom: 14 },

  // Sticky save
  stickyBar:        { padding: 16, paddingBottom: Platform.OS === 'ios' ? 32 : 16, backgroundColor: '#0D0D14', borderTopWidth: 1, borderTopColor: '#1E1E2E' },
  saveBtn:          { backgroundColor: '#7C6AF7', borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  saveBtnDisabled:  { backgroundColor: '#1E1E2E' },
  saveBtnText:      { color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },

  // Modal
  modalOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center' },
  modalBox:         { backgroundColor: '#13131F', borderRadius: 18, padding: 24, width: '88%', borderWidth: 1, borderColor: '#2A2A3A' },
  modalTitle:       { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  modalSub:         { fontSize: 13, color: '#666', marginBottom: 20 },
  roleList:         { gap: 8, marginBottom: 16 },
  roleRow:          { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#2A2A3A', backgroundColor: '#0D0D14' },
  roleRowActive:    { borderColor: '#7C6AF7', backgroundColor: '#7C6AF711' },
  roleRadio:        { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#444', marginRight: 10 },
  roleRadioActive:  { borderColor: '#7C6AF7', backgroundColor: '#7C6AF7' },
  roleLabel:        { fontSize: 14, color: '#888' },
  roleLabelActive:  { color: '#FFFFFF', fontWeight: '600' },
  passwordInput:    { backgroundColor: '#0D0D14', borderWidth: 1, borderColor: '#2A2A3A', borderRadius: 10, padding: 12, color: '#fff', fontSize: 14, marginBottom: 12 },
  authError:        { color: '#F75A5A', fontSize: 12, marginBottom: 10 },
  modalBtns:        { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalCancel:      { flex: 1, padding: 13, borderRadius: 10, borderWidth: 1, borderColor: '#2A2A3A', alignItems: 'center' },
  modalCancelText:  { color: '#888', fontSize: 14, fontWeight: '600' },
  modalConfirm:     { flex: 1, padding: 13, borderRadius: 10, backgroundColor: '#7C6AF7', alignItems: 'center' },
  modalConfirmText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});