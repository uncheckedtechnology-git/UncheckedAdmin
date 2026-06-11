// src/screens/dashboard/OnboardingManager.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Switch, TouchableOpacity, ActivityIndicator, Alert
} from 'react-native';
import { db } from '../../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

const DEFAULT_SCREENS = [
  {
    key: 'language',
    label: '🌐 Language Selection',
    desc: 'Ask user preferred language at start',
    visible: true,
    mandatory: true,
    skippable: false,
    order: 1,
    genderRule: 'all',
  },
  {
    key: 'identity',
    label: '👤 Identity Setup',
    desc: 'Name, DOB, gender, interested in',
    visible: true,
    mandatory: true,
    skippable: false,
    order: 2,
    genderRule: 'all',
  },
  {
    key: 'intent_sliders',
    label: '🎯 Intent Sliders',
    desc: 'What are you looking for (100-point distribution)',
    visible: true,
    mandatory: true,
    skippable: false,
    order: 3,
    genderRule: 'all',
  },
  {
    key: 'self_concerns',
    label: '💭 Self Concerns',
    desc: 'Personal traits user feels conscious about',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 4,
    genderRule: 'all',
  },
  {
    key: 'okay_with',
    label: '✅ I Am Okay With',
    desc: 'Traits user is comfortable with in others',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 5,
    genderRule: 'all',
  },
  {
    key: 'photo_upload',
    label: '📸 Photo Upload',
    desc: '6 photos — 3 personal + 3 lifestyle',
    visible: true,
    mandatory: true,
    skippable: false,
    order: 6,
    genderRule: 'all',
  },
  {
    key: 'emoji_mode',
    label: '😊 Emoji Mode Setup',
    desc: 'Option to upload stylized avatar photos',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 7,
    genderRule: 'all',
  },
  {
    key: 'bio_prompts',
    label: '✍️ Bio & Prompts',
    desc: 'Short bio and 3 prompt answers',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 8,
    genderRule: 'all',
  },
  {
    key: 'vibe',
    label: '⚡ Vibe On',
    desc: 'Quick personality and interest expression',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 9,
    genderRule: 'all',
  },
  {
    key: 'selfie_verification',
    label: '🤳 Selfie Verification',
    desc: 'Optional identity verification via selfie',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 10,
    genderRule: 'all',
  },
  {
    key: 'psycho_quiz',
    label: '🧠 Psycho Authenticity Quiz',
    desc: 'Compare stated vs actual intentions',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 11,
    genderRule: 'male',
  },
  {
    key: 'uncomfortable_questions',
    label: '🔞 Uncomfortable Questions',
    desc: 'Optional deep profile — earnings, intimacy prefs',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 12,
    genderRule: 'all',
  },
  {
    key: 'notification_permission',
    label: '🔔 Notification Permission',
    desc: 'Request push notification access',
    visible: true,
    mandatory: false,
    skippable: true,
    order: 13,
    genderRule: 'all',
  },
];

const GENDER_LABELS = {
  all: 'All Users',
  male: 'Male Only',
  female: 'Female Only',
};

const GENDER_COLORS = {
  all: '#3A86FF',
  male: '#06D6A0',
  female: '#E94560',
};

export default function OnboardingManager() {
  const [screens, setScreens] = useState(DEFAULT_SCREENS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(false);

  useEffect(() => { loadScreens(); }, []);

  const loadScreens = async () => {
    try {
      const snap = await getDoc(doc(db, 'config', 'onboardingScreens'));
      if (snap.exists()) {
        setScreens(snap.data().screens);
      }
    } catch (e) {
      Alert.alert('Error', 'Could not load onboarding config.');
    } finally {
      setLoading(false);
    }
  };

  const updateScreen = (key, field, value) => {
    setScreens(prev =>
      prev.map(s => s.key === key ? { ...s, [field]: value } : s)
    );
    setPendingChanges(true);
  };

  const cycleGenderRule = (key) => {
    const current = screens.find(s => s.key === key)?.genderRule;
    const next = current === 'all' ? 'male' : current === 'male' ? 'female' : 'all';
    updateScreen(key, 'genderRule', next);
  };

  const saveScreens = async () => {
    if (!pendingChanges) {
      Alert.alert('No Changes', 'Nothing to save.');
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'onboardingScreens'), {
        screens,
        updatedAt: serverTimestamp(),
        updatedBy: 'admin',
      });
      setPendingChanges(false);
      Alert.alert('✅ Saved', 'Onboarding flow updated. Main app reflects changes instantly.');
    } catch (e) {
      Alert.alert('Error', 'Could not save: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const resetAll = () => {
    Alert.alert('Reset', 'Reset to default onboarding flow?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', onPress: () => { setScreens(DEFAULT_SCREENS); setPendingChanges(true); } },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E94560" />
        <Text style={styles.loadingText}>Loading onboarding config...</Text>
      </View>
    );
  }

  const visibleCount = screens.filter(s => s.visible).length;
  const mandatoryCount = screens.filter(s => s.mandatory).length;

  return (
    <View style={styles.wrapper}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>🎯 Onboarding Flow Control</Text>
          <Text style={styles.bannerDesc}>
            Show or hide any onboarding screen. Set mandatory or optional. Control which gender sees which screen. All changes reflect instantly.
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{screens.length}</Text>
            <Text style={styles.statLabel}>Total Screens</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#06D6A0' }]}>{visibleCount}</Text>
            <Text style={styles.statLabel}>Visible</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#E94560' }]}>{mandatoryCount}</Text>
            <Text style={styles.statLabel}>Mandatory</Text>
          </View>
        </View>

        {pendingChanges && (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingText}>● Unsaved changes</Text>
          </View>
        )}

        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>Controls per screen:</Text>
          <Text style={styles.legendItem}>👁 Visible — Show this screen to users</Text>
          <Text style={styles.legendItem}>⭐ Mandatory — User cannot skip</Text>
          <Text style={styles.legendItem}>🏷 Gender — Tap to cycle: All → Male → Female</Text>
        </View>

        {/* Screen Cards */}
        {screens
          .sort((a, b) => a.order - b.order)
          .map((screen, i) => (
            <View key={i} style={[
              styles.screenCard,
              !screen.visible && styles.screenCardHidden,
            ]}>
              {/* Order badge */}
              <View style={styles.orderBadge}>
                <Text style={styles.orderText}>{screen.order}</Text>
              </View>

              <View style={styles.screenContent}>
                <View style={styles.screenTop}>
                  <Text style={[
                    styles.screenLabel,
                    !screen.visible && styles.screenLabelHidden,
                  ]}>
                    {screen.label}
                  </Text>

                  {/* Gender Rule Badge */}
                  <TouchableOpacity
                    style={[styles.genderBadge, { backgroundColor: GENDER_COLORS[screen.genderRule] + '20' }]}
                    onPress={() => cycleGenderRule(screen.key)}
                  >
                    <Text style={[styles.genderBadgeText, { color: GENDER_COLORS[screen.genderRule] }]}>
                      {GENDER_LABELS[screen.genderRule]}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.screenDesc}>{screen.desc}</Text>

                <View style={styles.toggleRow}>
                  {/* Visible Toggle */}
                  <View style={styles.toggleItem}>
                    <Text style={styles.toggleLabel}>👁 Visible</Text>
                    <Switch
                      value={screen.visible}
                      onValueChange={(val) => updateScreen(screen.key, 'visible', val)}
                      trackColor={{ false: '#DDD', true: '#3A86FF40' }}
                      thumbColor={screen.visible ? '#3A86FF' : '#AAA'}
                    />
                  </View>

                  {/* Mandatory Toggle */}
                  <View style={styles.toggleItem}>
                    <Text style={styles.toggleLabel}>⭐ Mandatory</Text>
                    <Switch
                      value={screen.mandatory}
                      onValueChange={(val) => updateScreen(screen.key, 'mandatory', val)}
                      trackColor={{ false: '#DDD', true: '#E9456040' }}
                      thumbColor={screen.mandatory ? '#E94560' : '#AAA'}
                      disabled={!screen.visible}
                    />
                  </View>

                  {/* Skippable Toggle */}
                  <View style={styles.toggleItem}>
                    <Text style={styles.toggleLabel}>⏭ Skippable</Text>
                    <Switch
                      value={screen.skippable}
                      onValueChange={(val) => updateScreen(screen.key, 'skippable', val)}
                      trackColor={{ false: '#DDD', true: '#06D6A040' }}
                      thumbColor={screen.skippable ? '#06D6A0' : '#AAA'}
                      disabled={!screen.visible}
                    />
                  </View>
                </View>
              </View>
            </View>
          ))}

        <TouchableOpacity style={styles.resetBtn} onPress={resetAll}>
          <Text style={styles.resetBtnText}>Reset to Default Flow</Text>
        </TouchableOpacity>

        <View style={{ height: 120 }} />
      </ScrollView>

      <View style={styles.saveContainer}>
        <TouchableOpacity
          style={[styles.saveBtn, !pendingChanges && styles.saveBtnDisabled]}
          onPress={saveScreens}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#FFF" />
            : <Text style={styles.saveBtnText}>
                {pendingChanges ? '💾 Save Onboarding Flow' : '✅ All Saved'}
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
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 8,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E' },
  statLabel: { fontSize: 11, color: '#888', marginTop: 2 },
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
  legend: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#E8F4FD',
    borderRadius: 10,
    padding: 12,
  },
  legendTitle: { fontSize: 12, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  legendItem: { fontSize: 11, color: '#555', marginTop: 2 },
  screenCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  screenCardHidden: {
    opacity: 0.5,
    backgroundColor: '#F8F8F8',
  },
  orderBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1A1A2E',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  orderText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  screenContent: { flex: 1 },
  screenTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  screenLabel: { fontSize: 14, fontWeight: '700', color: '#1A1A2E', flex: 1 },
  screenLabelHidden: { color: '#AAAAAA' },
  screenDesc: { fontSize: 12, color: '#888', marginBottom: 10 },
  genderBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    marginLeft: 8,
  },
  genderBadgeText: { fontSize: 10, fontWeight: '700' },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleItem: {
    flex: 1,
    backgroundColor: '#F8F8F8',
    borderRadius: 10,
    padding: 8,
    alignItems: 'center',
    gap: 4,
  },
  toggleLabel: { fontSize: 10, color: '#666', fontWeight: '600', textAlign: 'center' },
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