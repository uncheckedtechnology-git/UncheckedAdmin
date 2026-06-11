// src/screens/dashboard/AuthConfig.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Switch, TouchableOpacity, TextInput,
  ActivityIndicator, Alert
} from 'react-native';
import { db } from '../../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import AdminAuthModal from '../../components/AdminAuthModal';

const DEFAULT_CONFIG = {
  // Login Methods
  passwordLoginEnabled: true,
  otpLoginEnabled: true,
  emailLoginEnabled: true,

  // Device Control
  maxDevicesPerAccount: '2',
  forcePhoneVerification: true,
  sessionPersistenceEnabled: true,

  // OTP Settings
  otpExpirySeconds: '120',
  otpResendCooldownSeconds: '30',
  maxOtpAttempts: '5',

  // Password Settings
  minPasswordLength: '6',
  passwordResetViaOtpOnly: true,

  // Security
  suspiciousLoginDetection: true,
  deviceFingerprintingEnabled: true,
  forcedLogoutOnNewDevice: false,

  // Age Gate
  minimumAge: '18',
  ageGateEnabled: true,

  // Gender-based onboarding
  maleOnboardingStrict: true,
  femaleOnboardingRelaxed: true,
};

const CONFIG_GROUPS = [
  {
    group: '🔐 Login Methods',
    desc: 'Control which login methods are available to users',
    fields: [
      { key: 'passwordLoginEnabled', label: 'Password Login', desc: 'Allow password-based login', type: 'toggle' },
      { key: 'otpLoginEnabled', label: 'OTP Login', desc: 'Allow OTP-based login', type: 'toggle' },
      { key: 'emailLoginEnabled', label: 'Email Login', desc: 'Allow email as identifier', type: 'toggle' },
      { key: 'forcePhoneVerification', label: 'Force Phone Verification', desc: 'Phone verify mandatory even on email signup', type: 'toggle' },
    ],
  },
  {
    group: '📱 Device Control',
    desc: 'Manage how many devices can be active per account',
    fields: [
      { key: 'maxDevicesPerAccount', label: 'Max Devices Per Account', desc: 'How many devices can be logged in simultaneously', type: 'number' },
      { key: 'sessionPersistenceEnabled', label: 'Session Persistence', desc: 'Remember login on returning device', type: 'toggle' },
      { key: 'forcedLogoutOnNewDevice', label: 'Force Logout on New Device', desc: 'Log out old device when new one logs in', type: 'toggle' },
      { key: 'suspiciousLoginDetection', label: 'Suspicious Login Detection', desc: 'Flag unusual login patterns', type: 'toggle' },
      { key: 'deviceFingerprintingEnabled', label: 'Device Fingerprinting', desc: 'Track unique device identifiers', type: 'toggle' },
    ],
  },
  {
    group: '📩 OTP Settings',
    desc: 'Configure OTP behavior and limits',
    fields: [
      { key: 'otpExpirySeconds', label: 'OTP Expiry (seconds)', desc: 'How long OTP is valid', type: 'number' },
      { key: 'otpResendCooldownSeconds', label: 'Resend Cooldown (seconds)', desc: 'Wait time before resending OTP', type: 'number' },
      { key: 'maxOtpAttempts', label: 'Max OTP Attempts', desc: 'Max wrong OTP attempts before lockout', type: 'number' },
    ],
  },
  {
    group: '🔑 Password Settings',
    desc: 'Configure password rules',
    fields: [
      { key: 'minPasswordLength', label: 'Min Password Length', desc: 'Minimum characters required', type: 'number' },
      { key: 'passwordResetViaOtpOnly', label: 'Password Reset via OTP Only', desc: 'No email reset links — OTP only', type: 'toggle' },
    ],
  },
  {
    group: '🔞 Age Gate',
    desc: 'Control minimum age requirements per mode',
    fields: [
      { key: 'ageGateEnabled', label: 'Age Gate Enabled', desc: 'Enforce minimum age requirement', type: 'toggle' },
      { key: 'minimumAge', label: 'Minimum Age', desc: 'Minimum age for dating/polygamy/selective modes', type: 'number' },
    ],
  },
  {
    group: '⚧️ Gender-Based Onboarding',
    desc: 'Different onboarding rules per gender',
    fields: [
      { key: 'maleOnboardingStrict', label: 'Strict Male Onboarding', desc: 'Males must complete more mandatory screens', type: 'toggle' },
      { key: 'femaleOnboardingRelaxed', label: 'Relaxed Female Onboarding', desc: 'Females have fewer mandatory onboarding steps', type: 'toggle' },
    ],
  },
];

export default function AuthConfig() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState({});
  const [authVisible, setAuthVisible] = useState(false);
  
  useEffect(() => { loadConfig(); }, []);

  const loadConfig = async () => {
    try {
      const snap = await getDoc(doc(db, 'config', 'authConfig'));
      if (snap.exists()) {
        setConfig({ ...DEFAULT_CONFIG, ...snap.data().values });
      }
    } catch (e) {
      Alert.alert('Error', 'Could not load auth config.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
    setPendingChanges(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async (role) => {
    if (Object.keys(pendingChanges).length === 0) {
      Alert.alert('No Changes', 'Nothing to save.');
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'authConfig'), {
        values: config,
        updatedAt: serverTimestamp(),
        updatedBy: 'admin',
      });
      setPendingChanges({});
      Alert.alert('✅ Saved', 'Auth config saved. Main app will update instantly.');
    } catch (e) {
      Alert.alert('Error', 'Could not save: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E94560" />
        <Text style={styles.loadingText}>Loading auth config...</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>🔐 Authentication Control</Text>
          <Text style={styles.bannerDesc}>
            Control all login methods, device limits, OTP behavior, and gender-based onboarding rules from here.
          </Text>
        </View>

        {Object.keys(pendingChanges).length > 0 && (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingText}>
              ● {Object.keys(pendingChanges).length} unsaved change{Object.keys(pendingChanges).length > 1 ? 's' : ''}
            </Text>
          </View>
        )}

        {CONFIG_GROUPS.map((group, gi) => (
          <View key={gi} style={styles.group}>
            <View style={styles.groupHeader}>
              <Text style={styles.groupTitle}>{group.group}</Text>
              <Text style={styles.groupDesc}>{group.desc}</Text>
            </View>
            {group.fields.map((field, fi) => (
              <View key={fi} style={[
                styles.fieldRow,
                fi === group.fields.length - 1 && styles.fieldRowLast,
              ]}>
                <View style={styles.fieldInfo}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <Text style={styles.fieldDesc}>{field.desc}</Text>
                </View>
                {field.type === 'toggle' ? (
                  <Switch
                    value={config[field.key] === true || config[field.key] === 'true'}
                    onValueChange={(val) => handleChange(field.key, val)}
                    trackColor={{ false: '#DDD', true: '#E9456040' }}
                    thumbColor={config[field.key] ? '#E94560' : '#AAA'}
                  />
                ) : (
                  <TextInput
                    style={styles.input}
                    value={String(config[field.key])}
                    onChangeText={(val) => handleChange(field.key, val)}
                    keyboardType="numeric"
                    placeholderTextColor="#CCC"
                  />
                )}
              </View>
            ))}
          </View>
        ))}

        <View style={{ height: 120 }} />
      </ScrollView>

      <View style={styles.saveContainer}>
        <TouchableOpacity
          style={[styles.saveBtn, Object.keys(pendingChanges).length === 0 && styles.saveBtnDisabled]}
          // onPress={saveConfig}

          onPress={() => setAuthVisible(true)}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#FFF" />
            : <Text style={styles.saveBtnText}>
                {Object.keys(pendingChanges).length > 0
                  ? `💾 Save ${Object.keys(pendingChanges).length} Changes`
                  : '✅ All Saved'}
              </Text>
          }
        </TouchableOpacity>
        <AdminAuthModal
  visible={authVisible}
  onCancel={() => setAuthVisible(false)}
  onSuccess={(role) => {
    setAuthVisible(false);
    handleSave(role);
  }}
/>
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
  groupHeader: {
    backgroundColor: '#F8F8F8',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A1A2E',
    letterSpacing: 0.5,
  },
  groupDesc: {
    fontSize: 11,
    color: '#AAA',
    marginTop: 2,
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
  fieldInfo: { flex: 1, paddingRight: 12 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 2 },
  fieldDesc: { fontSize: 12, color: '#888' },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    color: '#1A1A2E',
    width: 70,
    textAlign: 'center',
    fontWeight: '600',
  },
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