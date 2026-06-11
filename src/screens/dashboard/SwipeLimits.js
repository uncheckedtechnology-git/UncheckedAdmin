// Swipe limits and engagement settings screen

import React, { useState, useEffect } from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { db } from '../../config/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import AdminAuthModal from '../../components/AdminAuthModal';

export default function SwipeLimits() {
  const [authVisible, setAuthVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(false);

  // Swipe limits
  const [swipeLimitsEnabled, setSwipeLimitsEnabled] = useState(true);
  const [swipesPerWindow, setSwipesPerWindow] = useState('8');
  const [windowDurationHours, setWindowDurationHours] = useState('8');

  // Reveal settings
  const [revealToUser, setRevealToUser] = useState(false);

  // Unlimited swipes
  const [unlimitedSwipesEnabled, setUnlimitedSwipesEnabled] = useState(true);
  const [unlimitedSwipesPrice, setUnlimitedSwipesPrice] = useState('49');
  const [unlimitedSwipesDurationHours, setUnlimitedSwipesDurationHours] = useState('24');

  // Reveal all likes
  const [revealAllLikesEnabled, setRevealAllLikesEnabled] = useState(true);
  const [revealAllLikesPrice, setRevealAllLikesPrice] = useState('99');

  // Super likes
  const [superLikesPerWeek, setSuperLikesPerWeek] = useState('2');
  const [superLikesPrice, setSuperLikesPrice] = useState('0');

  // Match settings
  const [matchExpiryHours, setMatchExpiryHours] = useState('24');
  const [deadChatDays, setDeadChatDays] = useState('7');
  const [matchCooldownDays, setMatchCooldownDays] = useState('3');

  // Load from Firebase
  useEffect(() => {
    loadSwipeLimits();
  }, []);

  const loadSwipeLimits = async () => {
    try {
      setLoading(true);
      const docRef = doc(db, 'config', 'swipeLimits');
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        setSwipeLimitsEnabled(data.swipeLimitsEnabled ?? true);
        setSwipesPerWindow(String(data.swipesPerWindow ?? 8));
        setWindowDurationHours(String(data.windowDurationHours ?? 8));
        setRevealToUser(data.revealToUser ?? false);
        setUnlimitedSwipesEnabled(data.unlimitedSwipesEnabled ?? true);
        setUnlimitedSwipesPrice(String(data.unlimitedSwipesPrice ?? 49));
        setUnlimitedSwipesDurationHours(String(data.unlimitedSwipesDurationHours ?? 24));
        setRevealAllLikesEnabled(data.revealAllLikesEnabled ?? true);
        setRevealAllLikesPrice(String(data.revealAllLikesPrice ?? 99));
        setSuperLikesPerWeek(String(data.superLikesPerWeek ?? 2));
        setSuperLikesPrice(String(data.superLikesPrice ?? 0));
        setMatchExpiryHours(String(data.matchExpiryHours ?? 24));
        setDeadChatDays(String(data.deadChatDays ?? 7));
        setMatchCooldownDays(String(data.matchCooldownDays ?? 3));
      }
      setPendingChanges(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to load swipe limits: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (role) => {
    try {
      setSaving(true);
      const docRef = doc(db, 'config', 'swipeLimits');

      const data = {
        swipeLimitsEnabled,
        swipesPerWindow: parseInt(swipesPerWindow) || 8,
        windowDurationHours: parseInt(windowDurationHours) || 8,
        revealToUser,
        unlimitedSwipesEnabled,
        unlimitedSwipesPrice: parseInt(unlimitedSwipesPrice) || 0,
        unlimitedSwipesDurationHours: parseInt(unlimitedSwipesDurationHours) || 24,
        revealAllLikesEnabled,
        revealAllLikesPrice: parseInt(revealAllLikesPrice) || 0,
        superLikesPerWeek: parseInt(superLikesPerWeek) || 2,
        superLikesPrice: parseInt(superLikesPrice) || 0,
        matchExpiryHours: parseInt(matchExpiryHours) || 24,
        deadChatDays: parseInt(deadChatDays) || 7,
        matchCooldownDays: parseInt(matchCooldownDays) || 3,
        updatedBy: role.id,
        updatedByLabel: role.label,
        updatedAt: new Date().toISOString(),
      };

      await setDoc(docRef, data);
      Alert.alert('Success', 'Swipe limits saved to Firebase');
      setPendingChanges(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to save: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (setter) => (value) => {
    setter(value);
    setPendingChanges(true);
  };

  const handleToggleChange = (setter) => (value) => {
    setter(value);
    setPendingChanges(true);
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#E94560" />
        <Text style={styles.loadingText}>Loading swipe limits...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.headerSection}>
        <Text style={styles.headerIcon}>↕</Text>
        <Text style={styles.headerTitle}>Swipe Limits & Engagement</Text>
        <Text style={styles.headerSubtitle}>Configure swiping, super likes, and match timers</Text>
      </View>

      {/* Pending Changes Indicator */}
      {pendingChanges && (
        <View style={styles.pendingBanner}>
          <Text style={styles.pendingIcon}>⚠</Text>
          <Text style={styles.pendingText}>Unsaved changes</Text>
        </View>
      )}

      {/* SECTION 1: Swipe Limits */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>💬 Swipe Limits</Text>
        <Text style={styles.sectionDescription}>
          Control free right swipes. Hidden from users (never revealed in UI).
        </Text>

        <View style={styles.toggleRow}>
          <View style={styles.toggleLabel}>
            <Text style={styles.toggleText}>Swipe limits enabled</Text>
            <Text style={styles.toggleSubtext}>Turn on/off the entire swipe limit system</Text>
          </View>
          <Switch
            value={swipeLimitsEnabled}
            onValueChange={handleToggleChange(setSwipeLimitsEnabled)}
            trackColor={{ false: '#444', true: '#E94560' }}
            thumbColor="#FFF"
          />
        </View>

        {swipeLimitsEnabled && (
          <>
            <View style={styles.inputRow}>
              <View style={styles.inputLabel}>
                <Text style={styles.inputText}>Right swipes per window</Text>
                <Text style={styles.inputSubtext}>Free swipes allowed before reset</Text>
              </View>
              <TextInput
                style={styles.numberInput}
                value={swipesPerWindow}
                onChangeText={handleInputChange(setSwipesPerWindow)}
                keyboardType="numeric"
                placeholder="8"
                placeholderTextColor="#888"
              />
            </View>

            <View style={styles.inputRow}>
              <View style={styles.inputLabel}>
                <Text style={styles.inputText}>Window duration (hours)</Text>
                <Text style={styles.inputSubtext}>Reset window. Rolling, not midnight reset</Text>
              </View>
              <TextInput
                style={styles.numberInput}
                value={windowDurationHours}
                onChangeText={handleInputChange(setWindowDurationHours)}
                keyboardType="numeric"
                placeholder="8"
                placeholderTextColor="#888"
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleLabel}>
                <Text style={styles.toggleText}>Reveal to user</Text>
                <Text style={styles.toggleSubtext}>Show swipe limit UI to users (NEVER recommend)</Text>
              </View>
              <Switch
                value={revealToUser}
                onValueChange={handleToggleChange(setRevealToUser)}
                trackColor={{ false: '#444', true: '#E94560' }}
                thumbColor="#FFF"
              />
            </View>
          </>
        )}
      </View>

      {/* SECTION 2: Unlimited Swipes Purchase */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔓 Unlimited Swipes Purchase</Text>
        <Text style={styles.sectionDescription}>
          Allow users to buy 24-hour unlimited swipes.
        </Text>

        <View style={styles.toggleRow}>
          <View style={styles.toggleLabel}>
            <Text style={styles.toggleText}>Unlimited swipes enabled</Text>
            <Text style={styles.toggleSubtext}>Users can purchase unlimited for 24hr</Text>
          </View>
          <Switch
            value={unlimitedSwipesEnabled}
            onValueChange={handleToggleChange(setUnlimitedSwipesEnabled)}
            trackColor={{ false: '#444', true: '#E94560' }}
            thumbColor="#FFF"
          />
        </View>

        {unlimitedSwipesEnabled && (
          <>
            <View style={styles.inputRow}>
              <View style={styles.inputLabel}>
                <Text style={styles.inputText}>Price (₹)</Text>
                <Text style={styles.inputSubtext}>Cost for 24-hour unlimited swipes</Text>
              </View>
              <TextInput
                style={styles.numberInput}
                value={unlimitedSwipesPrice}
                onChangeText={handleInputChange(setUnlimitedSwipesPrice)}
                keyboardType="numeric"
                placeholder="49"
                placeholderTextColor="#888"
              />
            </View>

            <View style={styles.inputRow}>
              <View style={styles.inputLabel}>
                <Text style={styles.inputText}>Duration (hours)</Text>
                <Text style={styles.inputSubtext}>How long unlimited swipes last</Text>
              </View>
              <TextInput
                style={styles.numberInput}
                value={unlimitedSwipesDurationHours}
                onChangeText={handleInputChange(setUnlimitedSwipesDurationHours)}
                keyboardType="numeric"
                placeholder="24"
                placeholderTextColor="#888"
              />
            </View>
          </>
        )}
      </View>

      {/* SECTION 3: Super Likes */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>⭐ Super Likes</Text>
        <Text style={styles.sectionDescription}>
          Free super likes per week. Shown at top of likes list with badge.
        </Text>

        <View style={styles.inputRow}>
          <View style={styles.inputLabel}>
            <Text style={styles.inputText}>Free super likes per week</Text>
            <Text style={styles.inputSubtext}>Resets every 7 days</Text>
          </View>
          <TextInput
            style={styles.numberInput}
            value={superLikesPerWeek}
            onChangeText={handleInputChange(setSuperLikesPerWeek)}
            keyboardType="numeric"
            placeholder="2"
            placeholderTextColor="#888"
          />
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputLabel}>
            <Text style={styles.inputText}>Purchase price per super like (₹)</Text>
            <Text style={styles.inputSubtext}>0 = cannot purchase extra (free only)</Text>
          </View>
          <TextInput
            style={styles.numberInput}
            value={superLikesPrice}
            onChangeText={handleInputChange(setSuperLikesPrice)}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor="#888"
          />
        </View>
      </View>

      {/* SECTION 4: Reveal All Likes */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>👁️ Reveal All Likes</Text>
        <Text style={styles.sectionDescription}>
          Allow users to pay to see all who liked them (instead of blurred).
        </Text>

        <View style={styles.toggleRow}>
          <View style={styles.toggleLabel}>
            <Text style={styles.toggleText}>Reveal all likes enabled</Text>
            <Text style={styles.toggleSubtext}>Users can pay to see all likes at once</Text>
          </View>
          <Switch
            value={revealAllLikesEnabled}
            onValueChange={handleToggleChange(setRevealAllLikesEnabled)}
            trackColor={{ false: '#444', true: '#E94560' }}
            thumbColor="#FFF"
          />
        </View>

        {revealAllLikesEnabled && (
          <View style={styles.inputRow}>
            <View style={styles.inputLabel}>
              <Text style={styles.inputText}>Price (₹)</Text>
              <Text style={styles.inputSubtext}>Cost to see all likes at once</Text>
            </View>
            <TextInput
              style={styles.numberInput}
              value={revealAllLikesPrice}
              onChangeText={handleInputChange(setRevealAllLikesPrice)}
              keyboardType="numeric"
              placeholder="99"
              placeholderTextColor="#888"
            />
          </View>
        )}
      </View>

      {/* SECTION 5: Match Timers */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>⏱️ Match & Chat Timers</Text>
        <Text style={styles.sectionDescription}>
          Control match expiry, dead chat detection, and cooldown periods.
        </Text>

        <View style={styles.inputRow}>
          <View style={styles.inputLabel}>
            <Text style={styles.inputText}>Match expiry (hours)</Text>
            <Text style={styles.inputSubtext}>If no message sent after match</Text>
          </View>
          <TextInput
            style={styles.numberInput}
            value={matchExpiryHours}
            onChangeText={handleInputChange(setMatchExpiryHours)}
            keyboardType="numeric"
            placeholder="24"
            placeholderTextColor="#888"
          />
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputLabel}>
            <Text style={styles.inputText}>Dead chat (days)</Text>
            <Text style={styles.inputSubtext}>No messages from EITHER side = dead</Text>
          </View>
          <TextInput
            style={styles.numberInput}
            value={deadChatDays}
            onChangeText={handleInputChange(setDeadChatDays)}
            keyboardType="numeric"
            placeholder="7"
            placeholderTextColor="#888"
          />
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputLabel}>
            <Text style={styles.inputText}>Match cooldown (days)</Text>
            <Text style={styles.inputSubtext}>Before profiles can reappear in swipe</Text>
          </View>
          <TextInput
            style={styles.numberInput}
            value={matchCooldownDays}
            onChangeText={handleInputChange(setMatchCooldownDays)}
            keyboardType="numeric"
            placeholder="3"
            placeholderTextColor="#888"
          />
        </View>
      </View>

      {/* Info section */}
      <View style={styles.infoBox}>
        <Text style={styles.infoIcon}>ℹ</Text>
        <Text style={styles.infoText}>
          All values are synchronised to Firestore in real-time. Changes take effect immediately after save. Swipe limits are NEVER revealed to users — they work silently.
        </Text>
      </View>

      {/* Save button */}
      <View style={styles.saveButtonContainer}>
        <TouchableOpacity
          style={[styles.saveButton, (saving || !pendingChanges) && styles.saveButtonDisabled]}
          onPress={() => setAuthVisible(true)}
          disabled={saving || !pendingChanges}
        >
          {saving ? (
            <ActivityIndicator color="#1A1A2E" size="small" />
          ) : (
            <Text style={styles.saveButtonText}>
              {pendingChanges ? 'Save Changes' : 'No Changes'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <AdminAuthModal
        visible={authVisible}
        onCancel={() => setAuthVisible(false)}
        onSuccess={(role) => {
          setAuthVisible(false);
          handleSave(role);
        }}
      />

      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A2E',
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#1A1A2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#AAA',
    marginTop: 12,
    fontSize: 14,
  },

  // Header
  headerSection: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    backgroundColor: '#242642',
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#E94560',
  },
  headerIcon: {
    fontSize: 28,
    color: '#E94560',
    fontWeight: '700',
    marginBottom: 4,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    color: '#AAA',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },

  // Pending banner
  pendingBanner: {
    backgroundColor: '#E94560',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  pendingIcon: {
    color: '#FFF',
    fontSize: 14,
    marginRight: 8,
  },
  pendingText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },

  // Sections
  section: {
    backgroundColor: '#242642',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#E94560',
  },
  sectionTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  sectionDescription: {
    color: '#888',
    fontSize: 12,
    marginBottom: 16,
    lineHeight: 16,
  },

  // Toggles
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1A2E',
  },
  toggleLabel: {
    flex: 1,
    marginRight: 12,
  },
  toggleText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  toggleSubtext: {
    color: '#888',
    fontSize: 12,
    marginTop: 3,
  },

  // Inputs
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1A2E',
  },
  inputLabel: {
    flex: 1,
    marginRight: 12,
  },
  inputText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  inputSubtext: {
    color: '#888',
    fontSize: 12,
    marginTop: 3,
  },
  numberInput: {
    backgroundColor: '#1A1A2E',
    color: '#FFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: 80,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: '#E94560',
  },

  // Info box
  infoBox: {
    backgroundColor: 'rgba(233, 69, 96, 0.1)',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#E94560',
    alignItems: 'flex-start',
  },
  infoIcon: {
    color: '#E94560',
    fontSize: 16,
    marginRight: 10,
    marginTop: 1,
  },
  infoText: {
    color: '#DDD',
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },

  // Save button
  saveButtonContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  saveButton: {
    backgroundColor: '#E94560',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#666',
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#1A1A2E',
    fontSize: 16,
    fontWeight: 'bold',
  },

  bottomSpacing: {
    height: 40,
  },
});