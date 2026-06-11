// src/screens/dashboard/MonetizationConfig.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator,
  Alert, Switch
} from 'react-native';
import { db } from '../../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

const DEFAULT_CONFIG = {
  // Premium Subscription
  premiumEnabled: true,
  premiumMonthlyPrice: '299',
  premiumQuarterlyPrice: '799',
  premiumYearlyPrice: '2499',
  premiumCurrency: 'INR',

  // Likes & Reveals
  freeRevealsDailyLimit: '2',
  superLikesWeeklyLimit: '2',
  paidRevealPrice: '19',
  lastFiveRejectedPrice: '49',
  reappearBoostPrice: '29',

  // Profile Boosts
  boostEnabled: true,
  boostPrice: '49',
  boostDurationMinutes: '30',
  boostDailyLimit: '3',

  // Selective Mode
  selectiveModeEnabled: true,
  selectiveModeDailyBasePrice: '9',
  selectiveModeMonthlyPrice: '399',
  selectiveModeUnlimitedSwipesPrice: '29',
  selectiveModeSwipeLimit: '10',

  // Dynamic Pricing
  dynamicPricingEnabled: true,
  dynamicPriceMinMultiplier: '0.5',
  dynamicPriceMaxMultiplier: '3.0',
  targetGenderRatio: '50',

  // Gifting
  giftingEnabled: true,
  giftingCommissionPercent: '15',
  giftingMinChatMessages: '10',
  giftingCooldownHours: '24',

  // Communities
  communityFreeLimit: '7',
  communityPaidJoinPrice: '9',

  // Destination Cards
  destinationCardsWeeklyFreeLimit: '5',
  destinationCardsReplayPrice: '19',

  // Rating Insights
  ratingInsightsPrice: '29',

  // Gifting Partners
  giftingPartnersEnabled: true,
  zeptoEnabled: true,
  swiggyEnabled: true,
  blinkitEnabled: true,
};

const CONFIG_GROUPS = [
  {
    group: '👑 Premium Subscription',
    color: '#FFD166',
    fields: [
      { key: 'premiumEnabled', label: 'Premium Enabled', type: 'toggle' },
      { key: 'premiumCurrency', label: 'Currency', type: 'text', desc: 'INR, USD etc.' },
      { key: 'premiumMonthlyPrice', label: 'Monthly Price', type: 'number', desc: '₹ per month' },
      { key: 'premiumQuarterlyPrice', label: 'Quarterly Price', type: 'number', desc: '₹ per quarter' },
      { key: 'premiumYearlyPrice', label: 'Yearly Price', type: 'number', desc: '₹ per year' },
    ],
  },
  {
    group: '❤️ Likes & Reveals',
    color: '#E94560',
    fields: [
      { key: 'freeRevealsDailyLimit', label: 'Free Reveals Per Day', type: 'number', desc: 'Free like reveals per day' },
      { key: 'superLikesWeeklyLimit', label: 'Super Likes Per Week (Free)', type: 'number', desc: 'Free super likes per week' },
      { key: 'paidRevealPrice', label: 'Paid Reveal Price', type: 'number', desc: '₹ per extra reveal' },
      { key: 'lastFiveRejectedPrice', label: 'Last 5 Rejected Price', type: 'number', desc: '₹ to see last 5 who passed' },
      { key: 'reappearBoostPrice', label: 'Reappear Boost Price', type: 'number', desc: '₹ to reappear to someone' },
    ],
  },
  {
    group: '🚀 Profile Boosts',
    color: '#3A86FF',
    fields: [
      { key: 'boostEnabled', label: 'Boosts Enabled', type: 'toggle' },
      { key: 'boostPrice', label: 'Boost Price', type: 'number', desc: '₹ per boost' },
      { key: 'boostDurationMinutes', label: 'Boost Duration (mins)', type: 'number', desc: 'How long a boost lasts' },
      { key: 'boostDailyLimit', label: 'Max Boosts Per Day', type: 'number', desc: 'Per user per day' },
    ],
  },
  {
    group: '💎 Selective Mode Pricing',
    color: '#8338EC',
    fields: [
      { key: 'selectiveModeEnabled', label: 'Selective Mode Enabled', type: 'toggle' },
      { key: 'selectiveModeDailyBasePrice', label: 'Daily Entry Fee (Base)', type: 'number', desc: '₹ base fee — adjusts dynamically' },
      { key: 'selectiveModeMonthlyPrice', label: 'Monthly Entry Fee', type: 'number', desc: '₹ per month (costs more per day than daily)' },
      { key: 'selectiveModeSwipeLimit', label: 'Daily Swipe Limit', type: 'number', desc: 'Max swipes per day inside Selective' },
      { key: 'selectiveModeUnlimitedSwipesPrice', label: 'Unlimited Swipes Price', type: 'number', desc: '₹ to unlock unlimited swipes' },
    ],
  },
  {
    group: '📊 Dynamic Pricing (Gender Ratio)',
    color: '#06D6A0',
    fields: [
      { key: 'dynamicPricingEnabled', label: 'Dynamic Pricing Enabled', type: 'toggle' },
      { key: 'targetGenderRatio', label: 'Target Female Ratio (%)', type: 'number', desc: 'Ideal % of female users (e.g. 50)' },
      { key: 'dynamicPriceMinMultiplier', label: 'Min Price Multiplier', type: 'number', desc: 'Lowest price factor (e.g. 0.5 = 50% of base)' },
      { key: 'dynamicPriceMaxMultiplier', label: 'Max Price Multiplier', type: 'number', desc: 'Highest price factor (e.g. 3.0 = 3x base)' },
    ],
  },
  {
    group: '🎁 Gifting',
    color: '#FF9F1C',
    fields: [
      { key: 'giftingEnabled', label: 'Gifting Enabled', type: 'toggle' },
      { key: 'giftingCommissionPercent', label: 'Commission (%)', type: 'number', desc: 'Platform cut on each gift transaction' },
      { key: 'giftingMinChatMessages', label: 'Min Messages to Unlock', type: 'number', desc: 'Chat threshold before gifting allowed' },
      { key: 'giftingCooldownHours', label: 'Gift Cooldown (hours)', type: 'number', desc: 'Wait time between gifts to same person' },
    ],
  },
  {
    group: '🚚 Delivery Partners',
    color: '#EF476F',
    fields: [
      { key: 'giftingPartnersEnabled', label: 'Delivery Partners Enabled', type: 'toggle' },
      { key: 'zeptoEnabled', label: 'Zepto Enabled', type: 'toggle' },
      { key: 'swiggyEnabled', label: 'Swiggy Instamart Enabled', type: 'toggle' },
      { key: 'blinkitEnabled', label: 'Blinkit Enabled', type: 'toggle' },
    ],
  },
  {
    group: '👥 Communities',
    color: '#118AB2',
    fields: [
      { key: 'communityFreeLimit', label: 'Free Community Limit', type: 'number', desc: 'Max communities user can join free' },
      { key: 'communityPaidJoinPrice', label: 'Paid Join Price', type: 'number', desc: '₹ to join after free limit' },
    ],
  },
  {
    group: '🌍 Destination Cards',
    color: '#3A86FF',
    fields: [
      { key: 'destinationCardsWeeklyFreeLimit', label: 'Weekly Free Cards', type: 'number', desc: 'Cards shown per week for free' },
      { key: 'destinationCardsReplayPrice', label: 'Replay Price', type: 'number', desc: '₹ to replay before weekly reset' },
    ],
  },
  {
    group: '⭐ Rating Insights',
    color: '#FFD166',
    fields: [
      { key: 'ratingInsightsPrice', label: 'Rating Insights Price', type: 'number', desc: '₹ to see your own rating and feedback' },
    ],
  },
];

export default function MonetizationConfig() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState({});

  useEffect(() => { loadConfig(); }, []);

  const loadConfig = async () => {
    try {
      const snap = await getDoc(doc(db, 'config', 'monetization'));
      if (snap.exists()) {
        setConfig({ ...DEFAULT_CONFIG, ...snap.data().values });
      }
    } catch (e) {
      Alert.alert('Error', 'Could not load monetization config.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
    setPendingChanges(prev => ({ ...prev, [key]: value }));
  };

  const saveConfig = async () => {
    if (Object.keys(pendingChanges).length === 0) {
      Alert.alert('No Changes', 'Nothing to save.');
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'monetization'), {
        values: config,
        updatedAt: serverTimestamp(),
        updatedBy: 'admin',
      });
      setPendingChanges({});
      Alert.alert('✅ Saved', 'Monetization config saved. Main app updates instantly.');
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
        <Text style={styles.loadingText}>Loading monetization config...</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>💰 Monetization Control</Text>
          <Text style={styles.bannerDesc}>
            Control all pricing, limits, and revenue settings. Dynamic pricing adjusts Selective Mode fees based on live gender ratio automatically.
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
            <View style={[styles.groupHeader, { borderLeftColor: group.color }]}>
              <Text style={styles.groupTitle}>{group.group}</Text>
            </View>
            {group.fields.map((field, fi) => (
              <View key={fi} style={[
                styles.fieldRow,
                fi === group.fields.length - 1 && styles.fieldRowLast,
              ]}>
                <View style={styles.fieldInfo}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  {field.desc && <Text style={styles.fieldDesc}>{field.desc}</Text>}
                </View>
                {field.type === 'toggle' ? (
                  <Switch
                    value={config[field.key] === true || config[field.key] === 'true'}
                    onValueChange={(val) => handleChange(field.key, val)}
                    trackColor={{ false: '#DDD', true: group.color + '40' }}
                    thumbColor={config[field.key] ? group.color : '#AAA'}
                  />
                ) : (
                  <TextInput
                    style={[styles.input, { borderColor: group.color + '40' }]}
                    value={String(config[field.key])}
                    onChangeText={(val) => handleChange(field.key, val)}
                    keyboardType={field.type === 'number' ? 'decimal-pad' : 'default'}
                    placeholderTextColor="#CCC"
                    autoCapitalize="none"
                    autoCorrect={false}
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
          onPress={saveConfig}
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
    borderLeftWidth: 4,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A1A2E',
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
  fieldInfo: { flex: 1, paddingRight: 12 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 2 },
  fieldDesc: { fontSize: 11, color: '#AAA' },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    color: '#1A1A2E',
    width: 80,
    textAlign: 'center',
    fontWeight: '600',
    borderWidth: 1,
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