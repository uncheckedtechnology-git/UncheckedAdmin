// src/screens/dashboard/LanguageTone.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Modal, Switch } from 'react-native';
import { db } from '../../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

const ADMIN_ROLES = [
  { id: 'admin', label: 'Admin (You)', password: 'admin123' },
  { id: 'intern1', label: 'Intern 1', password: 'intern1pass' },
  { id: 'intern2', label: 'Intern 2', password: 'intern2pass' },
  { id: 'intern3', label: 'Intern 3', password: 'intern3pass' },
];

function AdminAuthModal({ visible, onSuccess, onCancel }) {
  const [selectedRole, setSelectedRole] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const handleVerify = () => {
    if (!selectedRole) { setError('Select your role.'); return; }
    const role = ADMIN_ROLES.find(r => r.id === selectedRole);
    if (role.password !== password) { setError('Wrong password.'); return; }
    setError(''); setPassword(''); setSelectedRole(null);
    onSuccess(role);
  };
  const handleCancel = () => { setPassword(''); setSelectedRole(null); setError(''); onCancel(); };
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={s.overlay}>
        <View style={s.modal}>
          <Text style={s.modalTitle}>🔐 Confirm Save</Text>
          <Text style={s.modalSub}>Who is making this change?</Text>
          <View style={s.roles}>
            {ADMIN_ROLES.map(r => (
              <TouchableOpacity key={r.id} style={[s.roleBtn, selectedRole === r.id && s.roleBtnActive]} onPress={() => { setSelectedRole(r.id); setError(''); }}>
                <Text style={[s.roleBtnText, selectedRole === r.id && s.roleBtnTextActive]}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {selectedRole && <TextInput style={s.passInput} placeholder="Password" placeholderTextColor="#AAA" secureTextEntry value={password} onChangeText={v => { setPassword(v); setError(''); }} autoFocus />}
          {error ? <Text style={s.errorText}>{error}</Text> : null}
          <View style={s.btnRow}>
            <TouchableOpacity style={s.cancelBtn} onPress={handleCancel}><Text style={s.cancelBtnText}>Cancel</Text></TouchableOpacity>
            <TouchableOpacity style={s.confirmBtn} onPress={handleVerify}><Text style={s.confirmBtnText}>Save</Text></TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const DEFAULT = {
  activeTone: 'humanized',
  humanizedEnabled: true,
  formalEnabled: true,
  copies: {
    onboarding_welcome_formal: { formal: "Welcome. Please complete your profile to get started.", humanized: "Okay, we'll make this quick — promise it won't be boring 😄" },
    onboarding_welcome_subtitle_formal: { formal: "Complete the following steps to set up your account.", humanized: "A few fun steps and you're in. Let's go." },
    onboarding_skip_formal: { formal: "Skip for now", humanized: "Nah, skip this 👋" },
    onboarding_photo_formal: { formal: "Upload your profile photos.", humanized: "Show your vibe. Not just your face." },
    onboarding_fatigue_formal: { formal: "We require some additional information.", humanized: "We know signups can feel like a chore. We'll be fast." },
    swipe_empty_formal: { formal: "No more profiles available in your area.", humanized: "You've seen everyone nearby 👀 Expand your filters?" },
    match_formal: { formal: "You have a new match.", humanized: "It's a match! Don't leave them on read 😏" },
    chat_expired_formal: { formal: "This conversation has expired.", humanized: "This chat went cold ❄️ You can rematch if you want." },
    selective_daily_fee_formal: { formal: "A daily entry fee applies for this mode.", humanized: "₹9/day — honestly we just don't want the riff-raff 😂" },
    selective_monthly_fee_formal: { formal: "Monthly subscription available at a higher per-day rate.", humanized: "Monthly plan costs more per day. We really don't want you here daily 😭 (jk)" },
    monogamy_request_formal: { formal: "This user has requested an exclusive conversation.", humanized: "They want you and only you 🥺 What do you say?" },
    monogamy_declined_formal: { formal: "The exclusivity request was declined. This match has expired.", humanized: "They said no to exclusivity. The match has ended. Their loss 💅" },
    emoji_mode_formal: { formal: "Enable Emoji Mode to protect your identity.", humanized: "Go incognito. Let your vibe do the talking 🎭" },
    reveal_profile_formal: { formal: "Reveal your real profile to this match.", humanized: "Ready to show the real you? No take-backs 😊" },
    gift_sent_formal: { formal: "Your gift has been sent.", humanized: "Gift on its way 🎁 You're a real one." },
    rating_prompt_formal: { formal: "Please rate your experience with this match before unmatching.", humanized: "Quick honest rating before you go? Takes 5 seconds ⭐" },
  }
};

export default function LanguageTone() {
  const [data, setData] = useState(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [expandedKey, setExpandedKey] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const snap = await getDoc(doc(db, 'config', 'languageTone'));
      if (snap.exists()) setData({ ...DEFAULT, ...snap.data() });
    } catch (e) {} finally { setLoading(false); }
  };

  const updateCopy = (key, tone, value) => {
    setData(prev => ({ ...prev, copies: { ...prev.copies, [key]: { ...prev.copies[key], [tone]: value } } }));
    setPending(true);
  };

  const handleAuthSuccess = async (role) => {
    setShowAuth(false); setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'languageTone'), { ...data, updatedAt: serverTimestamp(), updatedBy: role.id, updatedByLabel: role.label });
      setPending(false);
      Alert.alert('✅ Saved', `Language tone saved by ${role.label}.`);
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setSaving(false); }
  };

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#E94560" /></View>;

  const COPY_LABELS = {
    onboarding_welcome_formal: 'Onboarding — Welcome Title',
    onboarding_welcome_subtitle_formal: 'Onboarding — Welcome Subtitle',
    onboarding_skip_formal: 'Onboarding — Skip Button',
    onboarding_photo_formal: 'Onboarding — Photo Upload Prompt',
    onboarding_fatigue_formal: 'Onboarding — Fatigue Message',
    swipe_empty_formal: 'Swipe — No More Profiles',
    match_formal: 'Match — New Match Message',
    chat_expired_formal: 'Chat — Expired Message',
    selective_daily_fee_formal: 'Selective Mode — Daily Fee Notice',
    selective_monthly_fee_formal: 'Selective Mode — Monthly Fee Joke',
    monogamy_request_formal: 'Monogamy Mode — Request Message',
    monogamy_declined_formal: 'Monogamy Mode — Declined Message',
    emoji_mode_formal: 'Emoji Mode — Enable Prompt',
    reveal_profile_formal: 'Profile — Reveal Prompt',
    gift_sent_formal: 'Gifting — Gift Sent Message',
    rating_prompt_formal: 'Rating — Prompt Before Unmatch',
  };

  return (
    <View style={s.wrapper}>
      <AdminAuthModal visible={showAuth} onSuccess={handleAuthSuccess} onCancel={() => setShowAuth(false)} />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Banner */}
        <View style={s.banner}>
          <Text style={s.bannerTitle}>🗣️ Language Tone Control</Text>
          <Text style={s.bannerDesc}>Switch between formal and humanized copy across the entire app. Edit every string. Changes reflect instantly — no update needed.</Text>
        </View>

        {/* Active Tone Toggle */}
        <View style={s.toneCard}>
          <Text style={s.toneTitle}>Active Tone</Text>
          <Text style={s.toneDesc}>This controls which copy the main app uses globally.</Text>
          <View style={s.toneRow}>
            <TouchableOpacity
              style={[s.toneBtn, data.activeTone === 'formal' && s.toneBtnActive]}
              onPress={() => { setData(p => ({ ...p, activeTone: 'formal' })); setPending(true); }}
            >
              <Text style={[s.toneBtnText, data.activeTone === 'formal' && s.toneBtnTextActive]}>📋 Formal</Text>
              <Text style={s.toneBtnSub}>Professional, clean</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.toneBtn, data.activeTone === 'humanized' && s.toneBtnActiveHuman]}
              onPress={() => { setData(p => ({ ...p, activeTone: 'humanized' })); setPending(true); }}
            >
              <Text style={[s.toneBtnText, data.activeTone === 'humanized' && s.toneBtnTextActive]}>😄 Humanized</Text>
              <Text style={s.toneBtnSub}>Funny, relatable, viral</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Copy Pairs */}
        <Text style={s.sectionLabel}>COPY STRINGS — TAP TO EDIT</Text>
        {Object.keys(data.copies).map((key) => {
          const copy = data.copies[key];
          const isExpanded = expandedKey === key;
          const label = COPY_LABELS[key] || key;
          return (
            <View key={key} style={s.copyCard}>
              <TouchableOpacity style={s.copyHeader} onPress={() => setExpandedKey(isExpanded ? null : key)}>
                <View style={{ flex: 1 }}>
                  <Text style={s.copyLabel}>{label}</Text>
                  <Text style={s.copyPreview} numberOfLines={1}>
                    {data.activeTone === 'formal' ? copy.formal : copy.humanized}
                  </Text>
                </View>
                <Text style={s.expandArrow}>{isExpanded ? '▲' : '▼'}</Text>
              </TouchableOpacity>
              {isExpanded && (
                <View style={s.copyBody}>
                  <Text style={s.copyToneLabel}>📋 Formal Version</Text>
                  <TextInput
                    style={s.copyInput}
                    value={copy.formal}
                    onChangeText={v => updateCopy(key, 'formal', v)}
                    multiline
                    placeholderTextColor="#AAA"
                  />
                  <Text style={[s.copyToneLabel, { color: '#E94560', marginTop: 10 }]}>😄 Humanized Version</Text>
                  <TextInput
                    style={[s.copyInput, { borderColor: '#E9456040' }]}
                    value={copy.humanized}
                    onChangeText={v => updateCopy(key, 'humanized', v)}
                    multiline
                    placeholderTextColor="#AAA"
                  />
                  <View style={s.activeIndicator}>
                    <View style={[s.activeDot, { backgroundColor: data.activeTone === 'formal' ? '#3A86FF' : '#E94560' }]} />
                    <Text style={s.activeIndicatorText}>
                      Currently using: {data.activeTone === 'formal' ? 'Formal' : 'Humanized'}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          );
        })}
        <View style={{ height: 120 }} />
      </ScrollView>

      {pending && (
        <View style={s.pendingBanner}>
          <Text style={s.pendingText}>● Unsaved changes</Text>
        </View>
      )}
      <View style={s.saveContainer}>
        <TouchableOpacity style={[s.saveBtn, !pending && s.saveBtnOff]} onPress={() => { if (!pending) { Alert.alert('No Changes', 'Nothing to save.'); return; } setShowAuth(true); }} disabled={saving}>
          {saving ? <ActivityIndicator color="#FFF" /> : <Text style={s.saveBtnText}>{pending ? '💾 Save Language Settings' : '✅ All Saved'}</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#F0F0F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modal: { backgroundColor: '#FFF', borderRadius: 20, padding: 24, width: '100%' },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A2E', textAlign: 'center', marginBottom: 4 },
  modalSub: { fontSize: 14, color: '#888', textAlign: 'center', marginBottom: 20 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  roleBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#DDD', backgroundColor: '#F8F8F8' },
  roleBtnActive: { backgroundColor: '#1A1A2E', borderColor: '#1A1A2E' },
  roleBtnText: { fontSize: 13, color: '#666', fontWeight: '600' },
  roleBtnTextActive: { color: '#FFF' },
  passInput: { backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1A1A2E', marginBottom: 8, borderWidth: 1, borderColor: '#EEE' },
  errorText: { color: '#E94560', fontSize: 13, marginBottom: 8, textAlign: 'center' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#DDD', alignItems: 'center' },
  cancelBtnText: { color: '#888', fontSize: 14, fontWeight: '600' },
  confirmBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#E94560', alignItems: 'center' },
  confirmBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  banner: { margin: 16, backgroundColor: '#1A1A2E', borderRadius: 14, padding: 16 },
  bannerTitle: { color: '#FFF', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  bannerDesc: { color: '#AAA', fontSize: 13, lineHeight: 18 },
  toneCard: { marginHorizontal: 16, marginBottom: 16, backgroundColor: '#FFF', borderRadius: 14, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  toneTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  toneDesc: { fontSize: 12, color: '#AAA', marginBottom: 12 },
  toneRow: { flexDirection: 'row', gap: 10 },
  toneBtn: { flex: 1, borderRadius: 12, borderWidth: 1, borderColor: '#DDD', padding: 14, alignItems: 'center' },
  toneBtnActive: { backgroundColor: '#3A86FF', borderColor: '#3A86FF' },
  toneBtnActiveHuman: { backgroundColor: '#E94560', borderColor: '#E94560' },
  toneBtnText: { fontSize: 14, fontWeight: '700', color: '#666' },
  toneBtnTextActive: { color: '#FFF' },
  toneBtnSub: { fontSize: 11, color: '#AAA', marginTop: 3 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#AAA', letterSpacing: 1.5, paddingHorizontal: 16, marginBottom: 10 },
  copyCard: { marginHorizontal: 16, marginBottom: 8, backgroundColor: '#FFF', borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  copyHeader: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  copyLabel: { fontSize: 13, fontWeight: '700', color: '#1A1A2E', marginBottom: 2 },
  copyPreview: { fontSize: 12, color: '#AAA' },
  expandArrow: { color: '#CCC', fontSize: 12 },
  copyBody: { padding: 14, borderTopWidth: 1, borderTopColor: '#F0F0F0', backgroundColor: '#FAFAFA' },
  copyToneLabel: { fontSize: 12, fontWeight: '700', color: '#3A86FF', marginBottom: 6 },
  copyInput: { backgroundColor: '#FFF', borderRadius: 10, padding: 12, fontSize: 13, color: '#1A1A2E', borderWidth: 1, borderColor: '#EEE', minHeight: 50, textAlignVertical: 'top' },
  activeIndicator: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  activeDot: { width: 8, height: 8, borderRadius: 4 },
  activeIndicatorText: { fontSize: 11, color: '#AAA' },
  pendingBanner: { marginHorizontal: 16, marginBottom: 4, backgroundColor: '#FF9F1C20', borderRadius: 8, padding: 8, borderLeftWidth: 3, borderLeftColor: '#FF9F1C' },
  pendingText: { color: '#FF9F1C', fontSize: 12, fontWeight: '600' },
  saveContainer: { padding: 16, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#EEE', elevation: 8 },
  saveBtn: { backgroundColor: '#E94560', padding: 16, borderRadius: 12, alignItems: 'center' },
  saveBtnOff: { backgroundColor: '#CCC' },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});