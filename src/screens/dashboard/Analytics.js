// src/screens/dashboard/Analytics.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, Alert
} from 'react-native';
import { db } from '../../config/firebase';
import { collection, getCountFromServer, getDocs, query, where } from 'firebase/firestore';

export default function Analytics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      // Count total users
      const usersSnap = await getCountFromServer(collection(db, 'users'));
      const totalUsers = usersSnap.data().count;

      // Count communities
      const commSnap = await getCountFromServer(collection(db, 'communities'));
      const totalCommunities = commSnap.data().count;

      // Count reports
      const reportsSnap = await getCountFromServer(collection(db, 'reports'));
      const totalReports = reportsSnap.data().count;

      // Count matches
      const matchesSnap = await getCountFromServer(collection(db, 'matches'));
      const totalMatches = matchesSnap.data().count;

      setStats({
        totalUsers,
        totalCommunities,
        totalReports,
        totalMatches,
        activeFeatures: 0,
      });
      setLastRefresh(new Date().toLocaleTimeString());
    } catch (e) {
      // Firebase collections may not exist yet — show zeros
      setStats({
        totalUsers: 0,
        totalCommunities: 0,
        totalReports: 0,
        totalMatches: 0,
        activeFeatures: 0,
      });
      setLastRefresh(new Date().toLocaleTimeString());
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E94560" />
        <Text style={styles.loadingText}>Loading analytics...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>📊 Analytics</Text>
          <Text style={styles.headerSub}>Last refreshed: {lastRefresh}</Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={loadStats}>
          <Text style={styles.refreshBtnText}>↻ Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* Main Stats */}
      <View style={styles.statsGrid}>
        {[
          { label: 'Total Users', value: stats.totalUsers, color: '#3A86FF', icon: '👤' },
          { label: 'Total Matches', value: stats.totalMatches, color: '#E94560', icon: '❤️' },
          { label: 'Communities', value: stats.totalCommunities, color: '#06D6A0', icon: '👥' },
          { label: 'Reports', value: stats.totalReports, color: '#FF9F1C', icon: '🚨' },
        ].map((stat, i) => (
          <View key={i} style={[styles.statCard, { borderTopColor: stat.color }]}>
            <Text style={styles.statIcon}>{stat.icon}</Text>
            <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      {/* Phase Tracker */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🚀 Development Phases</Text>
        {[
          {
            phase: 'Phase 1 — Core App',
            status: 'In Progress',
            color: '#FF9F1C',
            items: ['Auth System', 'Onboarding', 'Swipe Screen', 'Chat System', 'Profile', 'Likes Screen', 'Admin App'],
          },
          {
            phase: 'Phase 2 — Engagement',
            status: 'Pending',
            color: '#AAA',
            items: ['Games', 'Gifting', 'Monogamy Mode', 'Circles', 'Dictionary', 'Destination Cards', 'Selective Mode'],
          },
          {
            phase: 'Phase 3 — Scale',
            status: 'Pending',
            color: '#AAA',
            items: ['New To City', 'Networking Mode', 'Polygamy Mode', 'AI Moderation', 'Instagram Sync'],
          },
        ].map((phase, i) => (
          <View key={i} style={styles.phaseCard}>
            <View style={styles.phaseHeader}>
              <Text style={styles.phaseTitle}>{phase.phase}</Text>
              <View style={[styles.phaseBadge, { backgroundColor: phase.color + '20' }]}>
                <Text style={[styles.phaseBadgeText, { color: phase.color }]}>{phase.status}</Text>
              </View>
            </View>
            <View style={styles.phaseItems}>
              {phase.items.map((item, j) => (
                <View key={j} style={styles.phaseItem}>
                  <Text style={styles.phaseItemText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>

      {/* Firebase Collections Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔥 Firebase Collections</Text>
        {[
          { name: 'config/featureToggles', desc: 'Feature on/off flags' },
          { name: 'config/theme', desc: 'UI theme variables' },
          { name: 'config/authConfig', desc: 'Auth settings' },
          { name: 'config/onboardingScreens', desc: 'Onboarding flow' },
          { name: 'config/contentManager', desc: 'Dynamic content' },
          { name: 'config/monetization', desc: 'Pricing config' },
          { name: 'users', desc: 'User profiles' },
          { name: 'matches', desc: 'Match records' },
          { name: 'chats/{matchId}/messages', desc: 'Chat messages' },
          { name: 'communities', desc: 'Community data' },
          { name: 'reports', desc: 'User reports' },
          { name: 'gifts', desc: 'Gift transactions' },
          { name: 'ratings', desc: 'User ratings' },
        ].map((col, i) => (
          <View key={i} style={styles.collectionRow}>
            <View style={styles.collectionDot} />
            <View style={styles.collectionInfo}>
              <Text style={styles.collectionName}>{col.name}</Text>
              <Text style={styles.collectionDesc}>{col.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F0F5' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#888', fontSize: 14 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1A1A2E',
  },
  headerTitle: { color: '#FFF', fontSize: 18, fontWeight: '700' },
  headerSub: { color: '#AAA', fontSize: 11, marginTop: 2 },
  refreshBtn: {
    backgroundColor: '#E94560',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  refreshBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 10,
  },
  statCard: {
    width: '47%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  statIcon: { fontSize: 24, marginBottom: 8 },
  statValue: { fontSize: 28, fontWeight: 'bold' },
  statLabel: { fontSize: 12, color: '#888', marginTop: 4, textAlign: 'center' },
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  phaseCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  phaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  phaseTitle: { fontSize: 13, fontWeight: '700', color: '#1A1A2E' },
  phaseBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  phaseBadgeText: { fontSize: 11, fontWeight: '700' },
  phaseItems: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  phaseItem: {
    backgroundColor: '#F0F0F5',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  phaseItemText: { fontSize: 11, color: '#555', fontWeight: '500' },
  collectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
  },
  collectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#06D6A0',
    marginRight: 12,
  },
  collectionInfo: { flex: 1 },
  collectionName: { fontSize: 13, fontWeight: '600', color: '#1A1A2E', fontFamily: 'monospace' },
  collectionDesc: { fontSize: 11, color: '#AAA', marginTop: 2 },
});