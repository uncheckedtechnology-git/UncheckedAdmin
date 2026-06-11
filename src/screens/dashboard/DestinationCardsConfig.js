// src/screens/dashboard/DestinationCardsConfig.js
// Saves to: config/destinationCards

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
  TextInput,
} from 'react-native';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import AdminAuthModal from '../../components/AdminAuthModal';

// ─── Defaults ─────────────────────────────────────────────────────────────────
const DEFAULT_CONFIG = {
  // Free allocation
  weeklyFreeCards: 5,

  // Replay
  replayAllowed: true,
  replayPrice: 29,

  // Sponsored trip
  sponsoredTripEnabled: true,
  tripRewardType: 'fullTrip',       // fullTrip | discount | voucher
  tripDiscountPercent: 50,          // used when tripRewardType = discount
  voucherValue: 5000,               // used when tripRewardType = voucher
  voucherPartner: '',               // brand name e.g. MakeMyTrip

  // Match rarity
  mutualMatchRarityEnabled: true,
  mutualMatchOddsPercent: 2,        // how rare a sponsored trip trigger is

  // Card expiry
  cardExpiryDays: 7,                // how long a card stays in queue

  // Sponsored trips toggle (separate from reward type)
  brandedTripsEnabled: false,       // Phase 2 — brand partnership trips
};

const REWARD_OPTIONS = [
  {
    id: 'fullTrip',
    label: 'Full Trip',
    description: 'Unchecked sponsors the entire trip for the matched couple',
    icon: '✈️',
  },
  {
    id: 'discount',
    label: 'Discount',
    description: 'Matched couple gets a % discount on their booking',
    icon: '🏷️',
  },
  {
    id: 'voucher',
    label: 'Voucher',
    description: 'A fixed-value voucher with a travel partner',
    icon: '🎟️',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SectionHeader = ({ title, subtitle }) => (
  <View style={s.sectionHeader}>
    <Text style={s.sectionTitle}>{title}</Text>
    {subtitle ? <Text style={s.sectionSubtitle}>{subtitle}</Text> : null}
  </View>
);

const FieldRow = ({ label, hint, children }) => (
  <View style={s.fieldRow}>
    <View style={s.fieldLabel}>
      <Text style={s.fieldLabelText}>{label}</Text>
      {hint ? <Text style={s.fieldHint}>{hint}</Text> : null}
    </View>
    <View style={s.fieldControl}>{children}</View>
  </View>
);

const NumberInput = ({ value, onChange, min = 0, suffix = '' }) => (
  <View style={s.numberInputWrap}>
    <TouchableOpacity
      style={s.stepBtn}
      onPress={() => onChange(Math.max(min, Number(value) - 1))}
    >
      <Text style={s.stepBtnText}>−</Text>
    </TouchableOpacity>
    <TextInput
      style={s.numberInput}
      value={String(value)}
      keyboardType="numeric"
      onChangeText={t => {
        const n = parseInt(t, 10);
        if (!isNaN(n) && n >= min) onChange(n);
      }}
    />
    <TouchableOpacity
      style={s.stepBtn}
      onPress={() => onChange(Number(value) + 1)}
    >
      <Text style={s.stepBtnText}>+</Text>
    </TouchableOpacity>
    {suffix ? <Text style={s.suffix}>{suffix}</Text> : null}
  </View>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function DestinationCardsConfig() {
  const [config, setConfig]         = useState(DEFAULT_CONFIG);
  const [original, setOriginal]     = useState(null);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [hasPending, setHasPending] = useState(false);
  const [authVisible, setAuthVisible] = useState(false);

  // ── Load ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'destinationCards'));
        if (snap.exists()) {
          const merged = { ...DEFAULT_CONFIG, ...snap.data() };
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

  // ── Pending ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!original) return;
    setHasPending(JSON.stringify(config) !== JSON.stringify(original));
  }, [config, original]);

  const update = (key, value) => setConfig(prev => ({ ...prev, [key]: value }));

  // ── Save ─────────────────────────────────────────────────────────────────
  const handleSave = async (role) => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'config', 'destinationCards'), {
        ...config,
        updatedBy:      role.id,
        updatedByLabel: role.label,
        updatedAt:      new Date().toISOString(),
      });
      setOriginal({ ...config });
      setHasPending(false);
      Alert.alert('Saved ✓', 'Destination Cards config saved.');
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

  return (
    <View style={s.container}>

      {/* Pending banner */}
      {hasPending && (
        <View style={s.pendingBanner}>
          <Text style={s.pendingText}>● Unsaved changes</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={s.scroll}>

        {/* ── Summary card ── */}
        <View style={s.summaryCard}>
          <Text style={s.summaryTitle}>🗺️ Destination Cards</Text>
          <Text style={s.summaryDesc}>
            Users get {config.weeklyFreeCards} cards/week. A mutual swipe right on the same
            destination triggers a {config.sponsoredTripEnabled ? 'sponsored trip reward' : 'match notification'}.
            Odds of a sponsored trip: {config.mutualMatchOddsPercent}%.
          </Text>
        </View>

        {/* ── Free Allocation ── */}
        <SectionHeader
          title="Weekly Free Cards"
          subtitle="How many destination cards each user gets per week."
        />

        <FieldRow label="Cards per week" hint="Resets every Monday at midnight">
          <NumberInput
            value={config.weeklyFreeCards}
            onChange={v => update('weeklyFreeCards', v)}
            min={1}
            suffix="cards"
          />
        </FieldRow>

        <FieldRow label="Card expiry" hint="Days before an unseen card expires from queue">
          <NumberInput
            value={config.cardExpiryDays}
            onChange={v => update('cardExpiryDays', v)}
            min={1}
            suffix="days"
          />
        </FieldRow>

        {/* ── Replay ── */}
        <SectionHeader
          title="Replay"
          subtitle="Allow users to re-watch a destination card they already swiped on."
        />

        <FieldRow label="Allow replay">
          <Switch
            value={config.replayAllowed}
            onValueChange={v => update('replayAllowed', v)}
            trackColor={{ false: '#E0E0E0', true: '#E91E8C' }}
            thumbColor="#fff"
          />
        </FieldRow>

        {config.replayAllowed && (
          <FieldRow label="Replay price" hint="₹ per replay">
            <NumberInput
              value={config.replayPrice}
              onChange={v => update('replayPrice', v)}
              min={0}
              suffix="₹"
            />
          </FieldRow>
        )}

        {/* ── Sponsored Trip ── */}
        <SectionHeader
          title="Sponsored Trip Reward"
          subtitle="When two users swipe right on the same destination card, they can win a trip together."
        />

        <FieldRow label="Enable sponsored trips">
          <Switch
            value={config.sponsoredTripEnabled}
            onValueChange={v => update('sponsoredTripEnabled', v)}
            trackColor={{ false: '#E0E0E0', true: '#E91E8C' }}
            thumbColor="#fff"
          />
        </FieldRow>

        {config.sponsoredTripEnabled && (
          <>
            {/* Reward type selector */}
            <Text style={s.inlineLabel}>Reward Type</Text>
            {REWARD_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt.id}
                style={[
                  s.rewardOption,
                  config.tripRewardType === opt.id && s.rewardOptionSelected,
                ]}
                onPress={() => update('tripRewardType', opt.id)}
              >
                <View style={s.rewardOptionLeft}>
                  <Text style={s.rewardIcon}>{opt.icon}</Text>
                  <View>
                    <Text style={[
                      s.rewardLabel,
                      config.tripRewardType === opt.id && s.rewardLabelSelected,
                    ]}>
                      {opt.label}
                    </Text>
                    <Text style={s.rewardDesc}>{opt.description}</Text>
                  </View>
                </View>
                <View style={[
                  s.radioOuter,
                  config.tripRewardType === opt.id && s.radioOuterSelected,
                ]}>
                  {config.tripRewardType === opt.id && <View style={s.radioInner} />}
                </View>
              </TouchableOpacity>
            ))}

            {/* Conditional fields per reward type */}
            {config.tripRewardType === 'discount' && (
              <FieldRow label="Discount percentage" hint="Applied to booking total">
                <NumberInput
                  value={config.tripDiscountPercent}
                  onChange={v => update('tripDiscountPercent', Math.min(100, v))}
                  min={1}
                  suffix="%"
                />
              </FieldRow>
            )}

            {config.tripRewardType === 'voucher' && (
              <>
                <FieldRow label="Voucher value" hint="₹ INR">
                  <NumberInput
                    value={config.voucherValue}
                    onChange={v => update('voucherValue', v)}
                    min={0}
                    suffix="₹"
                  />
                </FieldRow>
                <View style={s.fieldRow}>
                  <View style={s.fieldLabel}>
                    <Text style={s.fieldLabelText}>Voucher partner</Text>
                    <Text style={s.fieldHint}>Brand name shown to users</Text>
                  </View>
                  <TextInput
                    style={s.textFieldInput}
                    placeholder="e.g. MakeMyTrip"
                    placeholderTextColor="#CCC"
                    value={config.voucherPartner}
                    onChangeText={t => update('voucherPartner', t)}
                  />
                </View>
              </>
            )}

            {/* Match rarity */}
            <SectionHeader
              title="Trip Trigger Rarity"
              subtitle="Controls how often a mutual destination match actually awards a trip. Lower = rarer = more exciting."
            />

            <FieldRow label="Enable rarity filter">
              <Switch
                value={config.mutualMatchRarityEnabled}
                onValueChange={v => update('mutualMatchRarityEnabled', v)}
                trackColor={{ false: '#E0E0E0', true: '#E91E8C' }}
                thumbColor="#fff"
              />
            </FieldRow>

            {config.mutualMatchRarityEnabled && (
              <FieldRow label="Trip trigger odds" hint="% of mutual matches that win a trip">
                <NumberInput
                  value={config.mutualMatchOddsPercent}
                  onChange={v => update('mutualMatchOddsPercent', Math.min(100, v))}
                  min={1}
                  suffix="%"
                />
              </FieldRow>
            )}
          </>
        )}

        {/* ── Phase 2 ── */}
        <SectionHeader
          title="Brand Partnership Trips"
          subtitle="Phase 2 — Enable trips fully sponsored by travel brand partners."
        />

        <View style={s.phase2Card}>
          <View style={s.phase2Left}>
            <Text style={s.phase2Badge}>PHASE 2</Text>
            <Text style={s.phase2Label}>Branded Trips</Text>
            <Text style={s.phase2Desc}>
              Allow travel brands to sponsor destination cards directly.
              Toggling this on has no effect until Phase 2 is live.
            </Text>
          </View>
          <Switch
            value={config.brandedTripsEnabled}
            onValueChange={v => update('brandedTripsEnabled', v)}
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

  // Summary
  summaryCard: {
    backgroundColor: '#1A1A2E',
    borderRadius: 14,
    padding: 18,
    marginBottom: 8,
  },
  summaryTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 6 },
  summaryDesc:  { fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 19 },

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

  // Field row
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  fieldLabel:     { flex: 1, paddingRight: 12 },
  fieldLabelText: { fontSize: 14, fontWeight: '600', color: '#333' },
  fieldHint:      { fontSize: 11, color: '#BBB', marginTop: 2 },
  fieldControl:   { alignItems: 'flex-end' },

  // Number input
  numberInputWrap: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F0F0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 18, color: '#333', lineHeight: 20 },
  numberInput: {
    width: 52,
    height: 32,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A2E',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    marginHorizontal: 6,
    backgroundColor: '#FAFAFA',
  },
  suffix: { fontSize: 12, color: '#999', marginLeft: 6, minWidth: 30 },

  // Text field input (inline)
  textFieldInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#333',
    width: 140,
    backgroundColor: '#FAFAFA',
  },

  // Inline label
  inlineLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
    marginTop: 4,
  },

  // Reward option
  rewardOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: '#EFEFEF',
  },
  rewardOptionSelected: {
    borderColor: '#E91E8C',
    backgroundColor: '#FFF7FB',
  },
  rewardOptionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rewardIcon:       { fontSize: 22, marginRight: 12 },
  rewardLabel:      { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 2 },
  rewardLabelSelected: { color: '#E91E8C' },
  rewardDesc:       { fontSize: 12, color: '#AAA', lineHeight: 16, paddingRight: 8 },

  // Radio
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#DDD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: { borderColor: '#E91E8C' },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E91E8C',
  },

  // Phase 2 card
  phase2Card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F0E6FF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  phase2Left:  { flex: 1, paddingRight: 12 },
  phase2Badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F0E6FF',
    color: '#8B5CF6',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 6,
    overflow: 'hidden',
  },
  phase2Label: { fontSize: 14, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  phase2Desc:  { fontSize: 12, color: '#AAA', lineHeight: 17 },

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