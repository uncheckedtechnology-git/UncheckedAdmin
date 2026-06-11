// src/screens/dashboard/HomeScreen.js
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

// ─── All 21 screens organised into 9 groups ───────────────────────────────────
const GROUPS = [
  {
    title: 'USERS & COMMUNITY',
    accent: '#3A86FF',
    items: [
      { label: '👤 User Management',   desc: 'Profiles, bans & verification',         screen: 'UserManagement' },
      { label: '⏳ Waitlist Manager',  desc: 'Tiered waitlist & referral tiers',       screen: 'WaitlistManager' },
      { label: '👥 Community Manager', desc: 'Channels & community settings',          screen: 'CommunityManager' },
    ],
  },
  {
    title: 'ONBOARDING & PROFILES',
    accent: '#8338EC',
    items: [
      { label: '🎯 Onboarding Manager',   desc: 'Flow, steps & entry barriers',              screen: 'OnboardingManager' },
      { label: '🖼️ Onboarding UI Config', desc: 'Visual layout of onboarding screens',       screen: 'OnboardingUIConfig' },
      { label: '🃏 Profile Card Config',  desc: 'Fields & order shown on swipe cards',       screen: 'ProfileCardConfig' },
      { label: '👁️ Profile Visibility',  desc: 'Control who can see what',                  screen: 'ProfileVisibilityConfig' },
    ],
  },
  {
    title: 'DISCOVERY & ENGAGEMENT',
    accent: '#E91E8C',
    items: [
      { label: '↔️ Swipe Limits',       desc: 'Windows, timers & match cooldowns',     screen: 'SwipeLimits' },
      { label: '🗺️ Destination Cards',  desc: 'Trip rewards & card allocation',         screen: 'DestinationCardsConfig' },
    ],
  },
  {
    title: 'CONTENT & REELS',
    accent: '#FF9F1C',
    items: [
      { label: '📝 Content Manager', desc: 'Prompts, bubbles & slang dictionary',     screen: 'ContentManager' },
      { label: '🎬 Reels Config',    desc: 'YouTube, Instagram & TikTok feeds',       screen: 'ReelsConfig' },
    ],
  },
  {
    title: 'NOTIFICATIONS',
    accent: '#06D6A0',
    items: [
      { label: '🔔 Push Notifications', desc: 'Templates, schedules & targeting',     screen: 'PushNotificationConfig' },
    ],
  },
  {
    title: 'MONETIZATION',
    accent: '#F4A226',
    items: [
      { label: '💰 Monetization Config', desc: 'Pricing, plans & revenue settings',    screen: 'MonetizationConfig' },
      { label: '⚡ Feature Toggles',     desc: 'Enable or disable any feature live',   screen: 'FeatureToggles' },
    ],
  },
  {
    title: 'APP CONFIG',
    accent: '#118AB2',
    items: [
      { label: '🔐 Auth Config',       desc: 'Login methods & security rules',        screen: 'AuthConfig' },
      { label: '🎨 Theme Editor',      desc: 'Colors, fonts & border radius',         screen: 'ThemeEditor' },
      { label: '💬 Language & Tone',   desc: 'Formal vs humanized copy style',        screen: 'LanguageTone' },
    ],
  },
  {
    title: 'MODERATION & DATA',
    accent: '#EF476F',
    items: [
      { label: '🛡️ Moderation Panel', desc: 'Reports, bans & content flags',          screen: 'ModerationPanel' },
      { label: '📊 Analytics',         desc: 'Usage stats, funnels & retention',      screen: 'Analytics' },
    ],
  },
  {
    title: 'ADMIN ACCESS',
    accent: '#9B9BAA',
    items: [
      { label: '🔑 Role Manager', desc: 'Admin roles, passwords & change log',        screen: 'AdminRoleManager' },
    ],
  },
];

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const navigation = useNavigation();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoLetter}>U</Text>
          </View>
          <View>
            <Text style={styles.title}>Unchecked</Text>
            <Text style={styles.subtitle}>Admin Control Panel</Text>
          </View>
        </View>
        <View style={styles.statusRow}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Live — India Launch Mode</Text>
        </View>
      </View>

      {/* ── Stats Row ── */}
      <View style={styles.statsRow}>
        {[
          { label: 'Users',   value: '0' },
          { label: 'Matches', value: '0' },
          { label: 'Active',  value: '0' },
          { label: 'Panels',  value: '21' },
        ].map((s, i) => (
          <View key={i} style={styles.statCard}>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* ── Groups ── */}
      {GROUPS.map((group, gi) => (
        <View key={gi} style={styles.group}>

          {/* Group header */}
          <View style={[styles.groupHeader, { borderLeftColor: group.accent }]}>
            <Text style={[styles.groupTitle, { color: group.accent }]}>
              {group.title}
            </Text>
            <Text style={styles.groupCount}>
              {group.items.length} {group.items.length === 1 ? 'panel' : 'panels'}
            </Text>
          </View>

          {/* Cards */}
          {group.items.map((item, ii) => (
            <TouchableOpacity
              key={ii}
              style={styles.card}
              onPress={() => navigation.navigate(item.screen)}
              activeOpacity={0.7}
            >
              <View style={[styles.cardAccent, { backgroundColor: group.accent }]} />
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle}>{item.label}</Text>
                <Text style={styles.cardDesc}>{item.desc}</Text>
              </View>
              <Text style={[styles.cardArrow, { color: group.accent }]}>→</Text>
            </TouchableOpacity>
          ))}

        </View>
      ))}

      <View style={{ height: 48 }} />
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F0F5' },

  // Header
  header: {
    backgroundColor: '#1A1A2E',
    padding: 24,
    paddingTop: 32,
    paddingBottom: 28,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E91E8C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoLetter: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' },
  title:      { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', letterSpacing: 0.5 },
  subtitle:   { color: '#AAAAAA', fontSize: 13, marginTop: 2 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2A2A3E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  statusDot:  { width: 8, height: 8, borderRadius: 4, backgroundColor: '#06D6A0' },
  statusText: { color: '#06D6A0', fontSize: 12, fontWeight: '500' },

  // Stats
  statsRow: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#1A1A2E' },
  statLabel: { fontSize: 10, color: '#888888', marginTop: 3 },

  // Groups
  group: { paddingHorizontal: 16, marginBottom: 4 },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 3,
    paddingLeft: 10,
    marginTop: 24,
    marginBottom: 10,
  },
  groupTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  groupCount: { fontSize: 11, color: '#AAAAAA' },

  // Cards
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardAccent: { width: 4, alignSelf: 'stretch' },
  cardBody: {
    flex: 1,
    paddingVertical: 14,
    paddingLeft: 14,
    paddingRight: 8,
  },
  cardTitle: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 3 },
  cardDesc:  { fontSize: 12, color: '#888888' },
  cardArrow: { fontSize: 16, fontWeight: '600', paddingRight: 16 },
});