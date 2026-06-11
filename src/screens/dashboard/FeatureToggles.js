// src/screens/dashboard/FeatureToggles.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Switch, TouchableOpacity, ActivityIndicator, Alert
} from 'react-native';
import { db } from '../../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

// ─── ALL FEATURES DEFINED HERE ───────────────────────────────────────────────
const FEATURE_GROUPS = [
  {
    group: '🔑 Authentication',
    features: [
      { key: 'auth_password_login', label: 'Password Login', desc: 'Allow users to login with password' },
      { key: 'auth_otp_login', label: 'OTP Login', desc: 'Allow users to login with OTP' },
      { key: 'auth_email_login', label: 'Email Login', desc: 'Allow email as login method' },
      { key: 'auth_multi_device', label: 'Multi Device', desc: 'Allow login on multiple devices' },
    ],
  },
  {
    group: '🎯 Onboarding',
    features: [
      { key: 'onboarding_intent_sliders', label: 'Intent Sliders', desc: 'Show intent slider screen' },
      { key: 'onboarding_self_concerns', label: 'Self Concerns', desc: 'Show self concerns screen' },
      { key: 'onboarding_okay_with', label: 'I Am Okay With', desc: 'Show comfort preference screen' },
      { key: 'onboarding_emoji_mode', label: 'Emoji Mode Setup', desc: 'Show emoji mode in onboarding' },
      { key: 'onboarding_bio_prompts', label: 'Bio & Prompts', desc: 'Show bio and prompts screen' },
      { key: 'onboarding_vibe', label: 'Vibe Screen', desc: 'Show vibe on screen' },
      { key: 'onboarding_verification', label: 'Selfie Verification', desc: 'Show selfie verification screen' },
      { key: 'onboarding_psycho_quiz', label: 'Psycho Quiz', desc: 'Show authenticity quiz' },
      { key: 'onboarding_uncomfortable_q', label: 'Uncomfortable Questions', desc: 'Show uncomfortable questions' },
      { key: 'onboarding_progressive', label: 'Progressive Daily Questions', desc: 'Daily question prompts after onboarding' },
    ],
  },
  {
    group: '💬 Chat',
    features: [
      { key: 'chat_one_time_media', label: 'One-Time Media', desc: 'Allow one-time photos/videos/voice' },
      { key: 'chat_runtime_reaction', label: 'Runtime Reaction', desc: 'Capture reaction on one-time media open' },
      { key: 'chat_screenshot_notify', label: 'Screenshot Notification', desc: 'Notify when screenshot taken' },
      { key: 'chat_copy_paste_restrict', label: 'Copy-Paste Restriction', desc: 'Block paste in message input' },
      { key: 'chat_voice_notes', label: 'Voice Notes', desc: 'Allow sending voice notes' },
      { key: 'chat_entry_barriers', label: 'Entry Barriers', desc: 'Female-controlled conversation gates' },
      { key: 'chat_monogamy_mode', label: 'Monogamy Mode', desc: 'Exclusive chat mode between two users' },
      { key: 'chat_gifting', label: 'Gifting System', desc: 'Allow sending private gifts' },
      { key: 'chat_date_suggestions', label: 'Date Suggestions', desc: 'Suggest safe date locations' },
      { key: 'chat_games', label: 'Icebreaker Games', desc: 'Games inside chat' },
      { key: 'chat_rating_system', label: 'Rating System', desc: 'Female rates male before unmatch' },
    ],
  },
  {
    group: '👤 Profile',
    features: [
      { key: 'profile_emoji_mode', label: 'Emoji Mode', desc: 'Allow avatar/stylized profile photos' },
      { key: 'profile_archive', label: 'Archive Profile', desc: 'Allow users to archive their profile' },
      { key: 'profile_anti_copy', label: 'Anti-Copy Protection', desc: 'Duplicate image detection system' },
      { key: 'profile_instagram_sync', label: 'Instagram Sync', desc: 'Allow Instagram photo sync (Phase 2)' },
      { key: 'profile_audio_intro', label: 'Audio Intro', desc: 'Allow voice intro on profile' },
    ],
  },
  {
    group: '🔍 Discovery',
    features: [
      { key: 'discovery_circles', label: 'Circles System', desc: 'Green/red zone geographic filtering' },
      { key: 'discovery_super_likes', label: 'Super Likes', desc: 'Allow super likes on swipe' },
      { key: 'discovery_comments_on_like', label: 'Comments on Like', desc: 'Allow contextual comment with like' },
    ],
  },
  {
    group: '🌍 Explore Tab',
    features: [
      { key: 'explore_communities', label: 'Communities', desc: 'Interest-based community spaces' },
      { key: 'explore_reels', label: 'Reels Feed', desc: 'Dating culture short video feed' },
      { key: 'explore_dictionary', label: 'Dictionary', desc: 'Dating slang and language hub' },
      { key: 'explore_destination_cards', label: 'Destination Cards', desc: 'Out-of-city blind match cards' },
      { key: 'explore_sunday_sessions', label: 'Sunday Sessions', desc: 'Live Zoom group dating sessions' },
    ],
  },
  {
    group: '🎮 Modes',
    features: [
      { key: 'mode_dating', label: 'Dating Mode', desc: 'Primary romantic discovery mode' },
      { key: 'mode_friendship', label: 'Friendship Mode', desc: 'Platonic connection mode' },
      { key: 'mode_networking', label: 'Networking Mode', desc: 'Professional discovery mode' },
      { key: 'mode_new_to_city', label: 'New To City Mode ⭐', desc: 'City exploration and relocation mode' },
      { key: 'mode_selective', label: 'Selective Mode', desc: 'Premium invite-only mode (Phase 2)' },
      { key: 'mode_polygamy', label: 'Polygamy/ENM Mode', desc: 'Ethical non-monogamy mode (Phase 2)' },
    ],
  },
  {
    group: '💰 Monetization',
    features: [
      { key: 'monetization_premium', label: 'Premium Subscriptions', desc: 'Paid subscription plans' },
      { key: 'monetization_boosts', label: 'Profile Boosts', desc: 'Paid visibility boosts' },
      { key: 'monetization_reveals', label: 'Paid Reveals', desc: 'Pay to reveal blurred likes' },
      { key: 'monetization_selective_fee', label: 'Selective Mode Fee', desc: 'Daily male entry fee for selective mode' },
      { key: 'monetization_gifting_fee', label: 'Gifting Commission', desc: 'Platform fee on gift transactions' },
    ],
  },
];

// Default all features ON
const buildDefaults = () => {
  const defaults = {};
  FEATURE_GROUPS.forEach(g => g.features.forEach(f => { defaults[f.key] = true; }));
  return defaults;
};

export default function FeatureToggles() {
  const [features, setFeatures] = useState(buildDefaults());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState({});

  // Load from Firebase on mount
  useEffect(() => {
    loadFeatures();
  }, []);

  const loadFeatures = async () => {
    try {
      const docRef = doc(db, 'config', 'featureToggles');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setFeatures({ ...buildDefaults(), ...docSnap.data().toggles });
      }
    } catch (e) {
      Alert.alert('Load Error', 'Could not load features from Firebase. Using defaults.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (key, value) => {
    setFeatures(prev => ({ ...prev, [key]: value }));
    setPendingChanges(prev => ({ ...prev, [key]: value }));
  };

  const saveToFirebase = async () => {
    if (Object.keys(pendingChanges).length === 0) {
      Alert.alert('No Changes', 'Nothing to save.');
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'featureToggles'), {
        toggles: features,
        updatedAt: serverTimestamp(),
        updatedBy: 'admin',
      });
      setPendingChanges({});
      Alert.alert('✅ Saved', 'All feature toggles saved to Firebase. Main app will update instantly.');
    } catch (e) {
      Alert.alert('Save Error', 'Could not save to Firebase: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const resetAll = () => {
    Alert.alert(
      'Reset All Features',
      'This will turn ON all features. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset All ON',
          onPress: () => {
            const defaults = buildDefaults();
            setFeatures(defaults);
            setPendingChanges(defaults);
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E94560" />
        <Text style={styles.loadingText}>Loading features from Firebase...</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* Info Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>⚡ Live Feature Control</Text>
          <Text style={styles.bannerDesc}>
            Toggle any feature instantly. Changes sync to the main app in real time via Firebase — no update required.
          </Text>
        </View>

        {/* Pending Changes Indicator */}
        {Object.keys(pendingChanges).length > 0 && (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingText}>
              ● {Object.keys(pendingChanges).length} unsaved change{Object.keys(pendingChanges).length > 1 ? 's' : ''}
            </Text>
          </View>
        )}

        {/* Feature Groups */}
        {FEATURE_GROUPS.map((group, gi) => (
          <View key={gi} style={styles.group}>
            <Text style={styles.groupTitle}>{group.group}</Text>
            {group.features.map((feature, fi) => (
              <View key={fi} style={[
                styles.featureRow,
                fi === group.features.length - 1 && styles.featureRowLast
              ]}>
                <View style={styles.featureInfo}>
                  <Text style={styles.featureLabel}>{feature.label}</Text>
                  <Text style={styles.featureDesc}>{feature.desc}</Text>
                </View>
                <Switch
                  value={features[feature.key]}
                  onValueChange={(val) => handleToggle(feature.key, val)}
                  trackColor={{ false: '#DDDDDD', true: '#E9456040' }}
                  thumbColor={features[feature.key] ? '#E94560' : '#AAAAAA'}
                />
              </View>
            ))}
          </View>
        ))}

        <TouchableOpacity style={styles.resetBtn} onPress={resetAll}>
          <Text style={styles.resetBtnText}>Reset All Features ON</Text>
        </TouchableOpacity>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Sticky Save Button */}
      <View style={styles.saveContainer}>
        <TouchableOpacity
          style={[
            styles.saveBtn,
            Object.keys(pendingChanges).length === 0 && styles.saveBtnDisabled
          ]}
          onPress={saveToFirebase}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#FFFFFF" />
            : <Text style={styles.saveBtnText}>
                {Object.keys(pendingChanges).length > 0
                  ? `💾 Save ${Object.keys(pendingChanges).length} Changes to Firebase`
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
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F0F5' },
  loadingText: { marginTop: 12, color: '#888888', fontSize: 14 },
  container: { flex: 1 },
  banner: {
    margin: 16,
    backgroundColor: '#1A1A2E',
    borderRadius: 14,
    padding: 16,
  },
  bannerTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  bannerDesc: { color: '#AAAAAA', fontSize: 13, lineHeight: 18 },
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
    backgroundColor: '#FFFFFF',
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
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  featureRowLast: { borderBottomWidth: 0 },
  featureInfo: { flex: 1, paddingRight: 12 },
  featureLabel: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 2 },
  featureDesc: { fontSize: 12, color: '#888888' },
  resetBtn: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    alignItems: 'center',
  },
  resetBtnText: { color: '#888888', fontSize: 14 },
  saveContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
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
  saveBtnDisabled: { backgroundColor: '#CCCCCC' },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});