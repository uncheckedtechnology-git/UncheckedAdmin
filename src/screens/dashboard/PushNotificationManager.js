// src/screens/dashboard/PushNotificationManager.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, FlatList,
  Switch, Platform, Animated,
} from 'react-native';
import {
  collection, addDoc, getDocs, query,
  orderBy, limit, serverTimestamp, doc, updateDoc,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import AdminAuthModal from '../../components/AdminAuthModal';

// ─── Constants ────────────────────────────────────────────────────────────────
const ACCENT  = '#F75A9E';
const DARK    = '#0A0A12';
const CARD    = '#111120';
const BORDER  = '#1E1E2E';

const TABS = [
  { id: 'compose', label: 'Compose',   icon: '✏️' },
  { id: 'history', label: 'History',   icon: '📋' },
  { id: 'templates', label: 'Templates', icon: '📁' },
];

const SEGMENTS = [
  { id: 'all',       label: 'All Users',              icon: '👥', desc: 'Every registered user' },
  { id: 'women',     label: 'Women Only',             icon: '👩', desc: 'Female-identifying users' },
  { id: 'men',       label: 'Men Only',               icon: '👨', desc: 'Male-identifying users' },
  { id: 'new',       label: 'New Users',              icon: '🌱', desc: 'Joined in the last 7 days' },
  { id: 'inactive',  label: 'Inactive (7d+)',         icon: '😴', desc: 'No activity for 7+ days' },
  { id: 'premium',   label: 'Premium Users',          icon: '👑', desc: 'Active subscribers only' },
  { id: 'city',      label: 'Specific City',          icon: '📍', desc: 'Enter city name below' },
];

const NOTIF_TYPES = [
  { id: 'announcement', label: 'Announcement', icon: '📢', color: '#7C6AF7' },
  { id: 'feature',      label: 'Feature Drop',  icon: '✨', color: '#4FC6A4' },
  { id: 'promo',        label: 'Promotional',   icon: '🎁', color: '#F7A45A' },
  { id: 'reengagement', label: 'Re-engage',     icon: '💬', color: ACCENT },
  { id: 'alert',        label: 'Alert',         icon: '⚠️', color: '#FF6B6B' },
];

const BUILT_IN_TEMPLATES = [
  {
    id: 't1',
    name: 'New Feature Drop',
    type: 'feature',
    title: '✨ Something new just dropped',
    body: 'We just shipped something you\'ve been waiting for. Come check it out.',
    segment: 'all',
  },
  {
    id: 't2',
    name: 'Weekly Match Nudge',
    type: 'reengagement',
    title: '👀 Someone\'s waiting for you',
    body: 'You have people you haven\'t checked out yet. Don\'t leave them hanging.',
    segment: 'inactive',
  },
  {
    id: 't3',
    name: 'Premium Upsell',
    type: 'promo',
    title: '👑 Go premium, unlock everything',
    body: 'See who liked you, boost your profile, and get unlimited swipes. First month off.',
    segment: 'all',
  },
  {
    id: 't4',
    name: 'Welcome (New Users)',
    type: 'announcement',
    title: '👋 Welcome to Unchecked',
    body: 'You\'re in. Set up your profile and start meeting people today.',
    segment: 'new',
  },
  {
    id: 't5',
    name: 'Dead Chat Reminder',
    type: 'reengagement',
    title: '💬 Your chat is about to expire',
    body: '7 days of silence = match gone. Say something before it\'s too late.',
    segment: 'all',
  },
];

const formatDate = (ts) => {
  if (!ts) return '—';
  const d = ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
  return d.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const statusColor = {
  pending:  '#F7A45A',
  sent:     '#4FC6A4',
  failed:   '#FF6B6B',
  scheduled:'#7C6AF7',
};

// ════════════════════════════════════════════════════════════════════════════
export default function PushNotificationManager() {
  const [activeTab,     setActiveTab]     = useState('compose');
  const [authVisible,   setAuthVisible]   = useState(false);
  const [sending,       setSending]       = useState(false);
  const [history,       setHistory]       = useState([]);
  const [loadingHistory,setLoadingHistory]= useState(false);
  const tabAnim = useRef(new Animated.Value(0)).current;

  // ── Compose form state ─────────────────────────────────────────────────────
  const [form, setForm] = useState({
    title:       '',
    body:        '',
    type:        'announcement',
    segment:     'all',
    cityTarget:  '',
    imageURL:    '',
    deepLink:    '',
    scheduled:   false,
    scheduleTime:'',
  });

  const setF = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const isFormValid = form.title.trim().length > 0 && form.body.trim().length > 0
    && (form.segment !== 'city' || form.cityTarget.trim().length > 0);

  // ── Load history on tab switch ─────────────────────────────────────────────
  useEffect(() => {
    if (activeTab === 'history') loadHistory();
  }, [activeTab]);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const q    = query(collection(db, 'notificationQueue'), orderBy('createdAt', 'desc'), limit(40));
      const snap = await getDocs(q);
      setHistory(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  // ── Send ───────────────────────────────────────────────────────────────────
  const handleSendPress = () => {
    if (!isFormValid) {
      Alert.alert('Incomplete', 'Title and message are required. If targeting a city, enter a city name too.');
      return;
    }
    setAuthVisible(true);
  };

  const handleAuthSuccess = async (role) => {
    setSending(true);
    try {
      const payload = {
        title:        form.title.trim(),
        body:         form.body.trim(),
        type:         form.type,
        segment:      form.segment,
        cityTarget:   form.segment === 'city' ? form.cityTarget.trim() : null,
        imageURL:     form.imageURL.trim() || null,
        deepLink:     form.deepLink.trim() || null,
        scheduled:    form.scheduled,
        scheduleTime: form.scheduled ? form.scheduleTime.trim() : null,
        status:       form.scheduled ? 'scheduled' : 'pending',
        sentBy:       role.id,
        sentByLabel:  role.label,
        createdAt:    serverTimestamp(),
        sentAt:       null,
        failReason:   null,
      };

      await addDoc(collection(db, 'notificationQueue'), payload);

      // Reset form
      setForm({
        title: '', body: '', type: 'announcement',
        segment: 'all', cityTarget: '', imageURL: '',
        deepLink: '', scheduled: false, scheduleTime: '',
      });

      Alert.alert(
        form.scheduled ? '⏰ Scheduled!' : '📤 Queued!',
        form.scheduled
          ? 'Notification scheduled. Your Cloud Function will fire it at the set time.'
          : 'Notification added to queue. Your Cloud Function will pick it up shortly.',
      );

      // Switch to history
      setActiveTab('history');
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setSending(false);
    }
  };

  // ── Apply template ─────────────────────────────────────────────────────────
  const applyTemplate = (t) => {
    setForm(p => ({
      ...p,
      title:   t.title,
      body:    t.body,
      type:    t.type,
      segment: t.segment,
    }));
    setActiveTab('compose');
    Alert.alert('Template Applied', `"${t.name}" loaded into the compose form.`);
  };

  // ── Retry failed notification ──────────────────────────────────────────────
  const retryNotification = async (item) => {
    try {
      await updateDoc(doc(db, 'notificationQueue', item.id), { status: 'pending', failReason: null });
      setHistory(prev => prev.map(h => h.id === item.id ? { ...h, status: 'pending', failReason: null } : h));
      Alert.alert('Retrying', 'Status reset to pending. Cloud Function will retry.');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER HELPERS
  // ─────────────────────────────────────────────────────────────────────────

  const CharCount = ({ text, max }) => (
    <Text style={[styles.charCount, text.length > max * 0.9 && { color: '#F7A45A' },
      text.length >= max && { color: '#FF6B6B' }]}>
      {text.length}/{max}
    </Text>
  );

  const SectionLabel = ({ label }) => (
    <Text style={styles.sectionLabel}>{label}</Text>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // TAB: COMPOSE
  // ─────────────────────────────────────────────────────────────────────────
  const ComposeTab = () => (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>

      {/* Preview card */}
      <View style={styles.previewCard}>
        <View style={styles.previewBar}>
          <Text style={styles.previewBarText}>NOTIFICATION PREVIEW</Text>
        </View>
        <View style={styles.previewBody}>
          <View style={styles.previewAppRow}>
            <View style={styles.previewAppIcon}>
              <Text style={{ fontSize: 14 }}>
                {NOTIF_TYPES.find(t => t.id === form.type)?.icon || '📢'}
              </Text>
            </View>
            <Text style={styles.previewAppName}>Unchecked</Text>
            <Text style={styles.previewTime}>now</Text>
          </View>
          <Text style={[styles.previewTitle, !form.title && styles.previewPlaceholder]}>
            {form.title || 'Your notification title'}
          </Text>
          <Text style={[styles.previewBodyText, !form.body && styles.previewPlaceholder]} numberOfLines={2}>
            {form.body || 'Your notification message will appear here…'}
          </Text>
        </View>
      </View>

      {/* ── Notification type ── */}
      <SectionLabel label="TYPE" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}
        contentContainerStyle={{ gap: 8 }}>
        {NOTIF_TYPES.map(t => (
          <TouchableOpacity
            key={t.id}
            style={[styles.typeChip, form.type === t.id && { backgroundColor: t.color + '22', borderColor: t.color }]}
            onPress={() => setF('type', t.id)}
          >
            <Text style={styles.typeIcon}>{t.icon}</Text>
            <Text style={[styles.typeLabel, form.type === t.id && { color: t.color }]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── Title ── */}
      <SectionLabel label="TITLE" />
      <View style={styles.inputWrap}>
        <TextInput
          style={styles.input}
          placeholder="Push notification title…"
          placeholderTextColor="#333"
          value={form.title}
          onChangeText={v => setF('title', v.slice(0, 65))}
          maxLength={65}
        />
        <CharCount text={form.title} max={65} />
      </View>

      {/* ── Message ── */}
      <SectionLabel label="MESSAGE" />
      <View style={styles.inputWrap}>
        <TextInput
          style={[styles.input, styles.inputMulti]}
          placeholder="Write your message. Keep it punchy — users won't read long ones."
          placeholderTextColor="#333"
          value={form.body}
          onChangeText={v => setF('body', v.slice(0, 160))}
          multiline
          numberOfLines={3}
          maxLength={160}
          textAlignVertical="top"
        />
        <CharCount text={form.body} max={160} />
      </View>

      {/* ── Target segment ── */}
      <SectionLabel label="TARGET AUDIENCE" />
      <View style={styles.segmentGrid}>
        {SEGMENTS.map(seg => (
          <TouchableOpacity
            key={seg.id}
            style={[styles.segCard, form.segment === seg.id && styles.segCardActive]}
            onPress={() => setF('segment', seg.id)}
          >
            <Text style={styles.segIcon}>{seg.icon}</Text>
            <Text style={[styles.segLabel, form.segment === seg.id && styles.segLabelActive]}>
              {seg.label}
            </Text>
            <Text style={styles.segDesc}>{seg.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {form.segment === 'city' && (
        <TextInput
          style={[styles.input, { marginBottom: 18 }]}
          placeholder="Enter city name (e.g. Mumbai, Delhi…)"
          placeholderTextColor="#333"
          value={form.cityTarget}
          onChangeText={v => setF('cityTarget', v)}
        />
      )}

      {/* ── Optional fields ── */}
      <SectionLabel label="OPTIONAL" />
      <TextInput
        style={[styles.input, { marginBottom: 10 }]}
        placeholder="Image URL (banner image in notification)"
        placeholderTextColor="#333"
        value={form.imageURL}
        onChangeText={v => setF('imageURL', v)}
        autoCapitalize="none"
        keyboardType="url"
      />
      <TextInput
        style={[styles.input, { marginBottom: 18 }]}
        placeholder="Deep link (e.g. unchecked://screen/explore)"
        placeholderTextColor="#333"
        value={form.deepLink}
        onChangeText={v => setF('deepLink', v)}
        autoCapitalize="none"
        keyboardType="url"
      />

      {/* ── Schedule toggle ── */}
      <View style={styles.scheduleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.scheduleLabel}>Schedule for later</Text>
          <Text style={styles.scheduleSub}>Off = send immediately when Cloud Function picks it up</Text>
        </View>
        <Switch
          value={form.scheduled}
          onValueChange={v => setF('scheduled', v)}
          trackColor={{ false: '#1E1E2E', true: ACCENT + '55' }}
          thumbColor={form.scheduled ? ACCENT : '#444'}
          ios_backgroundColor="#1E1E2E"
        />
      </View>

      {form.scheduled && (
        <TextInput
          style={[styles.input, { marginBottom: 18 }]}
          placeholder="Schedule time (ISO 8601: 2025-06-01T18:30:00)"
          placeholderTextColor="#333"
          value={form.scheduleTime}
          onChangeText={v => setF('scheduleTime', v)}
          autoCapitalize="none"
        />
      )}

      {/* ── Send button ── */}
      <TouchableOpacity
        style={[styles.sendBtn, (!isFormValid || sending) && styles.sendBtnDisabled]}
        onPress={handleSendPress}
        disabled={!isFormValid || sending}
        activeOpacity={0.8}
      >
        {sending
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.sendBtnText}>
              {form.scheduled ? '⏰  Schedule Notification' : '🚀  Send Notification'}
            </Text>
        }
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // TAB: HISTORY
  // ─────────────────────────────────────────────────────────────────────────
  const HistoryTab = () => (
    loadingHistory ? (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={styles.loadingText}>Loading history…</Text>
      </View>
    ) : history.length === 0 ? (
      <View style={styles.center}>
        <Text style={styles.emptyIcon}>📭</Text>
        <Text style={styles.emptyTitle}>No notifications yet</Text>
        <Text style={styles.emptySub}>Sent notifications will appear here</Text>
      </View>
    ) : (
      <FlatList
        data={history}
        keyExtractor={i => i.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => {
          const typeInfo = NOTIF_TYPES.find(t => t.id === item.type) || NOTIF_TYPES[0];
          const segInfo  = SEGMENTS.find(s => s.id === item.segment) || SEGMENTS[0];
          const sc       = statusColor[item.status] || '#888';

          return (
            <View style={styles.historyCard}>
              {/* Type badge + status */}
              <View style={styles.historyTop}>
                <View style={[styles.typeBadge, { backgroundColor: typeInfo.color + '22', borderColor: typeInfo.color + '55' }]}>
                  <Text style={styles.typeBadgeIcon}>{typeInfo.icon}</Text>
                  <Text style={[styles.typeBadgeText, { color: typeInfo.color }]}>{typeInfo.label}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: sc + '22', borderColor: sc + '55' }]}>
                  <View style={[styles.statusDot, { backgroundColor: sc }]} />
                  <Text style={[styles.statusBadgeText, { color: sc }]}>
                    {item.status?.toUpperCase() || 'UNKNOWN'}
                  </Text>
                </View>
              </View>

              {/* Title + body */}
              <Text style={styles.historyTitle}>{item.title}</Text>
              <Text style={styles.historyBody} numberOfLines={2}>{item.body}</Text>

              {/* Meta row */}
              <View style={styles.historyMeta}>
                <Text style={styles.metaItem}>{segInfo.icon} {segInfo.label}{item.cityTarget ? ` · ${item.cityTarget}` : ''}</Text>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.metaItem}>by {item.sentByLabel || item.sentBy}</Text>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.metaItem}>{formatDate(item.createdAt)}</Text>
              </View>

              {/* Fail reason */}
              {item.status === 'failed' && item.failReason && (
                <View style={styles.failBox}>
                  <Text style={styles.failText}>⚠️ {item.failReason}</Text>
                  <TouchableOpacity style={styles.retryBtn} onPress={() => retryNotification(item)}>
                    <Text style={styles.retryBtnText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Scheduled time */}
              {item.status === 'scheduled' && item.scheduleTime && (
                <View style={styles.scheduleBox}>
                  <Text style={styles.scheduleBoxText}>⏰ Fires at: {item.scheduleTime}</Text>
                </View>
              )}
            </View>
          );
        }}
      />
    )
  );

  // ─────────────────────────────────────────────────────────────────────────
  // TAB: TEMPLATES
  // ─────────────────────────────────────────────────────────────────────────
  const TemplatesTab = () => (
    <FlatList
      data={BUILT_IN_TEMPLATES}
      keyExtractor={t => t.id}
      contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListHeaderComponent={
        <View style={styles.templateHeader}>
          <Text style={styles.templateHeaderTitle}>Built-in Templates</Text>
          <Text style={styles.templateHeaderSub}>
            Tap any template to load it into the compose form. You can edit before sending.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const typeInfo = NOTIF_TYPES.find(t => t.id === item.type) || NOTIF_TYPES[0];
        const segInfo  = SEGMENTS.find(s => s.id === item.segment) || SEGMENTS[0];

        return (
          <TouchableOpacity
            style={styles.templateCard}
            onPress={() => applyTemplate(item)}
            activeOpacity={0.8}
          >
            <View style={styles.templateTop}>
              <Text style={[styles.templateName]}>{item.name}</Text>
              <View style={[styles.typeBadge, { backgroundColor: typeInfo.color + '22', borderColor: typeInfo.color + '44' }]}>
                <Text style={styles.typeBadgeIcon}>{typeInfo.icon}</Text>
                <Text style={[styles.typeBadgeText, { color: typeInfo.color }]}>{typeInfo.label}</Text>
              </View>
            </View>
            <Text style={styles.templateTitle}>{item.title}</Text>
            <Text style={styles.templateBody}>{item.body}</Text>
            <View style={styles.templateFooter}>
              <Text style={styles.templateSeg}>{segInfo.icon} {segInfo.label}</Text>
              <View style={styles.useTemplateBtn}>
                <Text style={styles.useTemplateBtnText}>Use Template →</Text>
              </View>
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );

  // ─────────────────────────────────────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerIconWrap}>
          <Text style={{ fontSize: 20 }}>🔔</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Push Notifications</Text>
          <Text style={styles.headerSub}>Compose, target, schedule and track notifications</Text>
        </View>
      </View>

      {/* ── Tab bar ── */}
      <View style={styles.tabBar}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tabItem, activeTab === tab.id && styles.tabItemActive]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.id && styles.tabLabelActive]}>
              {tab.label}
            </Text>
            {activeTab === tab.id && <View style={styles.tabUnderline} />}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Tab content ── */}
      {activeTab === 'compose'   && <ComposeTab />}
      {activeTab === 'history'   && <HistoryTab />}
      {activeTab === 'templates' && <TemplatesTab />}

      {/* ── Admin Auth Modal ── */}
      <AdminAuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
        onSuccess={(role) => {
          setAuthVisible(false);
          handleAuthSuccess(role);
        }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root:         { flex: 1, backgroundColor: DARK },
  center:       { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText:  { color: '#555', marginTop: 12, fontSize: 14 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 50 : 58,
    paddingBottom: 14,
    backgroundColor: DARK,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  headerIconWrap: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: ACCENT + '22',
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#FFF' },
  headerSub:   { fontSize: 12, color: '#444', marginTop: 2 },

  // Tab bar
  tabBar: {
    flexDirection: 'row',
    backgroundColor: CARD,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  tabItem: {
    flex: 1, alignItems: 'center', paddingVertical: 12,
    gap: 3, position: 'relative',
  },
  tabItemActive:  {},
  tabIcon:        { fontSize: 16 },
  tabLabel:       { fontSize: 12, color: '#555', fontWeight: '600' },
  tabLabelActive: { color: ACCENT },
  tabUnderline: {
    position: 'absolute', bottom: 0, left: '20%', right: '20%',
    height: 2, borderRadius: 1, backgroundColor: ACCENT,
  },

  // Compose tab
  tabContent:  { padding: 16 },
  sectionLabel:{ fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: '#444', marginBottom: 8 },

  // Preview card
  previewCard: {
    backgroundColor: CARD, borderRadius: 14,
    borderWidth: 1, borderColor: BORDER,
    overflow: 'hidden', marginBottom: 22,
  },
  previewBar: {
    backgroundColor: ACCENT + '22', paddingHorizontal: 14, paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: ACCENT + '33',
  },
  previewBarText: { fontSize: 9, color: ACCENT, fontWeight: '800', letterSpacing: 1.5 },
  previewBody:    { padding: 14 },
  previewAppRow:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  previewAppIcon: {
    width: 22, height: 22, borderRadius: 6,
    backgroundColor: '#1E1E2E',
    justifyContent: 'center', alignItems: 'center',
  },
  previewAppName: { fontSize: 11, color: '#888', fontWeight: '600', flex: 1 },
  previewTime:    { fontSize: 10, color: '#555' },
  previewTitle:   { fontSize: 14, fontWeight: '700', color: '#EEE', marginBottom: 4 },
  previewBodyText:{ fontSize: 13, color: '#888', lineHeight: 18 },
  previewPlaceholder: { color: '#333', fontStyle: 'italic' },

  // Type chips
  typeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1.5, borderColor: BORDER,
    backgroundColor: CARD,
  },
  typeIcon:  { fontSize: 14 },
  typeLabel: { fontSize: 12, color: '#666', fontWeight: '600' },

  // Input
  inputWrap: { marginBottom: 18 },
  input: {
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER,
    paddingHorizontal: 14, paddingVertical: 12,
    color: '#EEE', fontSize: 14,
  },
  inputMulti:  { minHeight: 80, textAlignVertical: 'top' },
  charCount:   { fontSize: 11, color: '#444', textAlign: 'right', marginTop: 5 },

  // Segment grid
  segmentGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10,
  },
  segCard: {
    width: '47.5%',
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER,
    padding: 12, gap: 3,
  },
  segCardActive: { borderColor: ACCENT, backgroundColor: ACCENT + '11' },
  segIcon:       { fontSize: 18, marginBottom: 2 },
  segLabel:      { fontSize: 13, fontWeight: '700', color: '#888' },
  segLabelActive:{ color: ACCENT },
  segDesc:       { fontSize: 11, color: '#444', lineHeight: 15 },

  // Schedule row
  scheduleRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER,
    padding: 14, marginBottom: 14, gap: 12,
  },
  scheduleLabel: { fontSize: 14, fontWeight: '600', color: '#CCC', marginBottom: 2 },
  scheduleSub:   { fontSize: 11, color: '#444', lineHeight: 16 },

  // Send button
  sendBtn: {
    backgroundColor: ACCENT, borderRadius: 13,
    paddingVertical: 15, alignItems: 'center', marginTop: 4,
  },
  sendBtnDisabled: { backgroundColor: '#1A1A2A' },
  sendBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },

  // History card
  historyCard: {
    backgroundColor: CARD, borderRadius: 14,
    borderWidth: 1, borderColor: BORDER, padding: 14, gap: 8,
  },
  historyTop:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  historyTitle: { fontSize: 14, fontWeight: '700', color: '#EEE' },
  historyBody:  { fontSize: 13, color: '#666', lineHeight: 18 },
  historyMeta:  { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4, marginTop: 2 },
  metaItem:     { fontSize: 11, color: '#444' },
  metaDot:      { fontSize: 11, color: '#333' },

  // Type/status badge
  typeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 20, borderWidth: 1,
  },
  typeBadgeIcon: { fontSize: 12 },
  typeBadgeText: { fontSize: 11, fontWeight: '700' },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 20, borderWidth: 1,
  },
  statusDot:       { width: 6, height: 6, borderRadius: 3 },
  statusBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },

  // Fail / schedule boxes
  failBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FF6B6B11', borderRadius: 8,
    borderWidth: 1, borderColor: '#FF6B6B33', padding: 10, gap: 8,
  },
  failText:      { flex: 1, fontSize: 12, color: '#FF8888' },
  retryBtn:      { backgroundColor: '#FF6B6B33', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5 },
  retryBtnText:  { color: '#FF6B6B', fontSize: 12, fontWeight: '700' },
  scheduleBox:   { backgroundColor: '#7C6AF711', borderRadius: 8, borderWidth: 1, borderColor: '#7C6AF733', padding: 8 },
  scheduleBoxText:{ fontSize: 12, color: '#9988CC' },

  // Empty
  emptyIcon:  { fontSize: 44, marginBottom: 14 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 6 },
  emptySub:   { fontSize: 13, color: '#444' },

  // Templates
  templateHeader: { marginBottom: 14 },
  templateHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#EEE', marginBottom: 4 },
  templateHeaderSub:   { fontSize: 12, color: '#555', lineHeight: 17 },
  templateCard: {
    backgroundColor: CARD, borderRadius: 14,
    borderWidth: 1, borderColor: BORDER, padding: 14, gap: 6,
  },
  templateTop:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  templateName: { fontSize: 13, fontWeight: '700', color: '#AAA', flex: 1 },
  templateTitle:{ fontSize: 14, fontWeight: '700', color: '#EEE' },
  templateBody: { fontSize: 13, color: '#666', lineHeight: 18 },
  templateFooter: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginTop: 4,
  },
  templateSeg:       { fontSize: 12, color: '#555' },
  useTemplateBtn:    { backgroundColor: ACCENT + '22', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: ACCENT + '44' },
  useTemplateBtnText:{ fontSize: 12, color: ACCENT, fontWeight: '700' },
});