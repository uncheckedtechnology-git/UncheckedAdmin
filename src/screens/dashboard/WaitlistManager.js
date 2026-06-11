// src/screens/dashboard/WaitlistManager.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, ScrollView,
  Platform, Animated, RefreshControl,
} from 'react-native';
import {
  collection, getDocs, getDoc, doc, updateDoc, addDoc,
  query, orderBy, where, limit, serverTimestamp,
  writeBatch, getCountFromServer,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import AdminAuthModal from '../../components/AdminAuthModal';

// ─── Constants ────────────────────────────────────────────────────────────────
const ACCENT = '#4FC6A4';
const DARK   = '#0A0A12';
const CARD   = '#111120';
const BORDER = '#1E1E2E';

const WAVES = [
  { id: 1, label: 'Wave 1',  desc: 'Founders & early believers',  color: '#FFD700', icon: '👑', minReferrals: 10 },
  { id: 2, label: 'Wave 2',  desc: 'High-engagement referrers',   color: '#C0C0C0', icon: '⭐', minReferrals: 5  },
  { id: 3, label: 'Wave 3',  desc: 'Standard referral users',     color: '#CD7F32', icon: '🔶', minReferrals: 2  },
  { id: 4, label: 'Wave 4',  desc: 'Zero-referral signups',       color: '#7C6AF7', icon: '🔷', minReferrals: 0  },
];

const TABS = [
  { id: 'overview',  label: 'Overview',  icon: '📊' },
  { id: 'waitlist',  label: 'Waitlist',  icon: '⏳' },
  { id: 'invited',   label: 'Invited',   icon: '✅' },
];

const STATUS_COLORS = {
  waiting:  '#F7A45A',
  invited:  '#4FC6A4',
  joined:   '#7C6AF7',
  removed:  '#FF6B6B',
  banned:   '#FF3333',
};

const formatDate = (ts) => {
  if (!ts) return '—';
  const d = ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const getInitials = (s = '') =>
  s.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';

const waveColor = (waveId) => WAVES.find(w => w.id === waveId)?.color || '#888';

// ════════════════════════════════════════════════════════════════════════════
export default function WaitlistManager() {
  const [activeTab,     setActiveTab]     = useState('overview');
  const [users,         setUsers]         = useState([]);
  const [loading,       setLoading]       = useState(false);
  const [refreshing,    setRefreshing]    = useState(false);
  const [searchText,    setSearchText]    = useState('');
  const [waveFilter,    setWaveFilter]    = useState(0);     // 0 = all waves
  const [stats,         setStats]         = useState(null);
  const [loadingStats,  setLoadingStats]  = useState(true);
  const [selected,      setSelected]      = useState([]);    // multi-select IDs
  const [bulkMode,      setBulkMode]      = useState(false);
  const [actionTarget,  setActionTarget]  = useState(null);  // { users[], action }
  const [authVisible,   setAuthVisible]   = useState(false);
  const [inviteOpen,    setInviteOpen]    = useState(false); // add to waitlist form
  const [inviteForm,    setInviteForm]    = useState({ name: '', phone: '', email: '', wave: 4 });
  const searchTimer = useRef(null);

  // ── Load on tab change ─────────────────────────────────────────────────────
  useEffect(() => {
    loadStats();
    if (activeTab === 'waitlist') loadUsers('waiting');
    if (activeTab === 'invited')  loadUsers('invited');
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'overview') loadUsers(activeTab === 'waitlist' ? 'waiting' : 'invited');
  }, [waveFilter]);

  // ── Load stats ─────────────────────────────────────────────────────────────
  const loadStats = async () => {
    setLoadingStats(true);
    try {
      const base = collection(db, 'waitlist');
      const [total, waiting, invited, joined, w1, w2, w3, w4] = await Promise.all([
        getCountFromServer(base),
        getCountFromServer(query(base, where('status', '==', 'waiting'))),
        getCountFromServer(query(base, where('status', '==', 'invited'))),
        getCountFromServer(query(base, where('status', '==', 'joined'))),
        getCountFromServer(query(base, where('wave', '==', 1))),
        getCountFromServer(query(base, where('wave', '==', 2))),
        getCountFromServer(query(base, where('wave', '==', 3))),
        getCountFromServer(query(base, where('wave', '==', 4))),
      ]);
      setStats({
        total:   total.data().count,
        waiting: waiting.data().count,
        invited: invited.data().count,
        joined:  joined.data().count,
        waves:   [w1, w2, w3, w4].map(w => w.data().count),
      });
    } catch {
      setStats(null);
    } finally {
      setLoadingStats(false);
    }
  };

  // ── Load users ─────────────────────────────────────────────────────────────
  const loadUsers = useCallback(async (status) => {
    setLoading(true);
    setSelected([]);
    setBulkMode(false);
    try {
      let q = query(
        collection(db, 'waitlist'),
        where('status', '==', status),
        orderBy('joinedAt', 'asc'),
        limit(100),
      );
      if (waveFilter > 0) {
        q = query(
          collection(db, 'waitlist'),
          where('status', '==', status),
          where('wave', '==', waveFilter),
          orderBy('joinedAt', 'asc'),
          limit(100),
        );
      }
      const snap = await getDocs(q);
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [waveFilter]);

  const onRefresh = () => {
    setRefreshing(true);
    loadStats();
    loadUsers(activeTab === 'waitlist' ? 'waiting' : 'invited');
  };

  // ── Search (client-side on loaded list) ────────────────────────────────────
  const filtered = users.filter(u => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return (
      (u.name         || '').toLowerCase().includes(q) ||
      (u.phone        || '').toLowerCase().includes(q) ||
      (u.email        || '').toLowerCase().includes(q) ||
      (u.referralCode || '').toLowerCase().includes(q) ||
      (u.id           || '').toLowerCase().includes(q)
    );
  });

  // ── Toggle select ──────────────────────────────────────────────────────────
  const toggleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const selectAll = () => setSelected(filtered.map(u => u.id));
  const clearSel  = () => { setSelected([]); setBulkMode(false); };

  // ── Single / bulk action trigger ───────────────────────────────────────────
  const triggerAction = (action, targetUsers) => {
    setActionTarget({ action, users: targetUsers });
    setAuthVisible(true);
  };

  // ── Execute action after auth ──────────────────────────────────────────────
  const handleAuthSuccess = async (role) => {
    if (!actionTarget) return;
    const { action, users: targets } = actionTarget;
    const batch = writeBatch(db);

    try {
      targets.forEach(u => {
        const ref = doc(db, 'waitlist', u.id);
        const base = { updatedBy: role.id, updatedByLabel: role.label, updatedAt: serverTimestamp() };

        if (action === 'invite') {
          batch.update(ref, { ...base, status: 'invited', invitedAt: serverTimestamp() });
        } else if (action === 'moveWave1') {
          batch.update(ref, { ...base, wave: 1 });
        } else if (action === 'moveWave2') {
          batch.update(ref, { ...base, wave: 2 });
        } else if (action === 'moveWave3') {
          batch.update(ref, { ...base, wave: 3 });
        } else if (action === 'moveWave4') {
          batch.update(ref, { ...base, wave: 4 });
        } else if (action === 'remove') {
          batch.update(ref, { ...base, status: 'removed' });
        } else if (action === 'ban') {
          batch.update(ref, { ...base, status: 'banned' });
        } else if (action === 'requeue') {
          batch.update(ref, { ...base, status: 'waiting' });
        }
      });

      await batch.commit();

      const names = targets.length === 1
        ? (targets[0].name || targets[0].id)
        : `${targets.length} users`;

      Alert.alert('Done ✓', `${action} applied to ${names}.`);
      loadStats();
      loadUsers(activeTab === 'waitlist' ? 'waiting' : 'invited');
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setActionTarget(null);
      setSelected([]);
      setBulkMode(false);
    }
  };

  // ── Add to waitlist manually ───────────────────────────────────────────────
  const handleManualAdd = () => {
    if (!inviteForm.name.trim() && !inviteForm.phone.trim() && !inviteForm.email.trim()) {
      Alert.alert('Required', 'Enter at least a name, phone, or email.');
      return;
    }
    triggerAction('_manualAdd', []);
  };

  const handleAddAuthSuccess = async (role) => {
    try {
      await addDoc(collection(db, 'waitlist'), {
        name:          inviteForm.name.trim()  || null,
        phone:         inviteForm.phone.trim() || null,
        email:         inviteForm.email.trim() || null,
        wave:          inviteForm.wave,
        status:        'waiting',
        referralCount: 0,
        referralCode:  Math.random().toString(36).slice(2, 8).toUpperCase(),
        source:        'manual_admin',
        addedBy:       role.id,
        addedByLabel:  role.label,
        joinedAt:      serverTimestamp(),
        updatedAt:     serverTimestamp(),
      });
      setInviteForm({ name: '', phone: '', email: '', wave: 4 });
      setInviteOpen(false);
      Alert.alert('Added ✓', 'User added to waitlist.');
      loadStats();
      if (activeTab === 'waitlist') loadUsers('waiting');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // OVERVIEW TAB
  // ─────────────────────────────────────────────────────────────────────────
  const OverviewTab = () => (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>

      {loadingStats ? (
        <View style={styles.centerPad}>
          <ActivityIndicator color={ACCENT} />
        </View>
      ) : !stats ? (
        <Text style={styles.errorText}>Could not load stats</Text>
      ) : (
        <>
          {/* Top stat cards */}
          <View style={styles.statGrid}>
            {[
              { label: 'Total Signups', value: stats.total,   icon: '📝', color: '#7C6AF7' },
              { label: 'Waiting',       value: stats.waiting, icon: '⏳', color: '#F7A45A' },
              { label: 'Invited',       value: stats.invited, icon: '✉️', color: ACCENT    },
              { label: 'Joined App',    value: stats.joined,  icon: '🎉', color: '#F75A9E' },
            ].map(s => (
              <View key={s.label} style={[styles.statCard, { borderColor: s.color + '44' }]}>
                <Text style={styles.statIcon}>{s.icon}</Text>
                <Text style={[styles.statValue, { color: s.color }]}>{s.value.toLocaleString()}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* Wave breakdown */}
          <Text style={styles.sectionLabel}>WAVE BREAKDOWN</Text>
          {WAVES.map((wave, i) => {
            const count  = stats.waves[i] || 0;
            const pct    = stats.total > 0 ? (count / stats.total) * 100 : 0;
            return (
              <View key={wave.id} style={styles.waveRow}>
                <View style={[styles.waveIconWrap, { backgroundColor: wave.color + '22' }]}>
                  <Text style={styles.waveIcon}>{wave.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.waveRowTop}>
                    <Text style={styles.waveLabel}>{wave.label}</Text>
                    <Text style={[styles.waveCount, { color: wave.color }]}>{count.toLocaleString()}</Text>
                  </View>
                  <Text style={styles.waveDesc}>{wave.desc} · {wave.minReferrals}+ referrals</Text>
                  <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: wave.color }]} />
                  </View>
                </View>
              </View>
            );
          })}

          {/* Referral tip */}
          <View style={styles.tipBox}>
            <Text style={styles.tipIcon}>💡</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.tipTitle}>How waves work</Text>
              <Text style={styles.tipBody}>
                Users are auto-assigned a wave when they join the waitlist based on referral count.
                Wave 1 (10+ referrals) gets invited first. You can manually move anyone up or down
                from the Waitlist tab.
              </Text>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // WAITLIST / INVITED LIST TAB
  // ─────────────────────────────────────────────────────────────────────────
  const ListTab = ({ status }) => {
    const actions = status === 'waiting'
      ? [
          { id: 'invite',    label: '✉️  Invite',     color: ACCENT   },
          { id: 'moveWave1', label: '👑 → Wave 1',    color: '#FFD700' },
          { id: 'moveWave2', label: '⭐ → Wave 2',    color: '#C0C0C0' },
          { id: 'moveWave3', label: '🔶 → Wave 3',    color: '#CD7F32' },
          { id: 'moveWave4', label: '🔷 → Wave 4',    color: '#7C6AF7' },
          { id: 'remove',    label: '🗑  Remove',      color: '#FF6B6B' },
          { id: 'ban',       label: '🚫 Ban',          color: '#FF3333' },
        ]
      : [
          { id: 'requeue',   label: '↩️  Re-queue',   color: '#F7A45A' },
          { id: 'remove',    label: '🗑  Remove',      color: '#FF6B6B' },
        ];

    const selectedUsers = filtered.filter(u => selected.includes(u.id));

    return (
      <View style={{ flex: 1 }}>
        {/* Search + filter bar */}
        <View style={styles.listControls}>
          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Name, phone, email, ID…"
              placeholderTextColor="#333"
              value={searchText}
              onChangeText={setSearchText}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {!!searchText && (
              <TouchableOpacity onPress={() => setSearchText('')}>
                <Text style={styles.clearX}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Wave filter pills */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}
            contentContainerStyle={{ gap: 6 }}>
            {[{ id: 0, label: 'All', icon: '🌊' }, ...WAVES].map(w => (
              <TouchableOpacity
                key={w.id}
                style={[styles.waveChip, waveFilter === w.id && { borderColor: waveColor(w.id) || ACCENT, backgroundColor: (waveColor(w.id) || ACCENT) + '22' }]}
                onPress={() => setWaveFilter(w.id)}
              >
                <Text style={styles.waveChipIcon}>{w.icon}</Text>
                <Text style={[styles.waveChipLabel, waveFilter === w.id && { color: waveColor(w.id) || ACCENT }]}>
                  {w.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Bulk toolbar */}
        {bulkMode && selected.length > 0 && (
          <View style={styles.bulkBar}>
            <Text style={styles.bulkCount}>{selected.length} selected</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {actions.map(a => (
                <TouchableOpacity
                  key={a.id}
                  style={[styles.bulkAction, { borderColor: a.color + '66', backgroundColor: a.color + '18' }]}
                  onPress={() => triggerAction(a.id, selectedUsers)}
                >
                  <Text style={[styles.bulkActionText, { color: a.color }]}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity onPress={clearSel} style={styles.bulkClear}>
              <Text style={styles.bulkClearText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Select all / bulk toggle row */}
        <View style={styles.selectRow}>
          <TouchableOpacity onPress={() => setBulkMode(!bulkMode)}>
            <Text style={styles.selectRowBtn}>{bulkMode ? '✕ Cancel' : '☑ Select'}</Text>
          </TouchableOpacity>
          {bulkMode && (
            <TouchableOpacity onPress={selectAll}>
              <Text style={styles.selectRowBtn}>Select All ({filtered.length})</Text>
            </TouchableOpacity>
          )}
          <Text style={styles.selectRowCount}>{filtered.length} shown</Text>
        </View>

        {/* List */}
        {loading ? (
          <View style={styles.centerPad}>
            <ActivityIndicator color={ACCENT} />
            <Text style={styles.loadingText}>Loading…</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.centerPad}>
            <Text style={styles.emptyIcon}>{searchText ? '🔎' : '⏳'}</Text>
            <Text style={styles.emptyTitle}>{searchText ? 'No results' : `No ${status} users`}</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={u => u.id}
            contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT} />}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item: u }) => {
              const wave    = WAVES.find(w => w.id === u.wave) || WAVES[3];
              const isSelec = selected.includes(u.id);

              return (
                <TouchableOpacity
                  style={[styles.userCard, isSelec && styles.userCardSelected]}
                  onPress={() => bulkMode ? toggleSelect(u.id) : null}
                  onLongPress={() => { setBulkMode(true); toggleSelect(u.id); }}
                  activeOpacity={bulkMode ? 0.6 : 1}
                >
                  {/* Checkbox */}
                  {bulkMode && (
                    <View style={[styles.checkbox, isSelec && styles.checkboxActive]}>
                      {isSelec && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                  )}

                  {/* Avatar */}
                  <View style={[styles.avatar, { backgroundColor: wave.color + '22', borderColor: wave.color + '55' }]}>
                    <Text style={[styles.avatarText, { color: wave.color }]}>{getInitials(u.name)}</Text>
                  </View>

                  {/* Info */}
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.userName} numberOfLines={1}>
                        {u.name || 'Anonymous'}
                      </Text>
                      <View style={[styles.wavePill, { backgroundColor: wave.color + '22', borderColor: wave.color + '44' }]}>
                        <Text style={styles.wavePillIcon}>{wave.icon}</Text>
                        <Text style={[styles.wavePillText, { color: wave.color }]}>{wave.label}</Text>
                      </View>
                    </View>
                    <Text style={styles.userContact} numberOfLines={1}>
                      {u.phone || u.email || u.id}
                    </Text>
                    <View style={styles.metaRow}>
                      <Text style={styles.metaText}>📅 {formatDate(u.joinedAt)}</Text>
                      {!!u.referralCode && (
                        <Text style={styles.metaText}>🔗 {u.referralCode}</Text>
                      )}
                      <View style={[styles.refBadge, { backgroundColor: u.referralCount > 0 ? ACCENT + '22' : '#1E1E2E' }]}>
                        <Text style={[styles.refBadgeText, { color: u.referralCount > 0 ? ACCENT : '#444' }]}>
                          {u.referralCount || 0} referrals
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Single action button (non-bulk) */}
                  {!bulkMode && (
                    <View style={styles.singleActions}>
                      {status === 'waiting' && (
                        <TouchableOpacity
                          style={styles.inviteBtn}
                          onPress={() => triggerAction('invite', [u])}
                        >
                          <Text style={styles.inviteBtnText}>Invite</Text>
                        </TouchableOpacity>
                      )}
                      {status === 'invited' && (
                        <TouchableOpacity
                          style={styles.requeueBtn}
                          onPress={() => triggerAction('requeue', [u])}
                        >
                          <Text style={styles.requeueBtnText}>Re-queue</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.removeBtn}
                        onPress={() => triggerAction('remove', [u])}
                      >
                        <Text style={styles.removeBtnText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </TouchableOpacity>
              );
            }}
          />
        )}
      </View>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  // MANUAL ADD FORM (slide-up)
  // ─────────────────────────────────────────────────────────────────────────
  const ManualAddForm = () => (
    <View style={styles.addFormWrap}>
      <View style={styles.addForm}>
        <View style={styles.addFormHandle} />
        <Text style={styles.addFormTitle}>Add to Waitlist</Text>

        <TextInput
          style={styles.formInput}
          placeholder="Full name"
          placeholderTextColor="#333"
          value={inviteForm.name}
          onChangeText={v => setInviteForm(p => ({ ...p, name: v }))}
        />
        <TextInput
          style={styles.formInput}
          placeholder="Phone number"
          placeholderTextColor="#333"
          value={inviteForm.phone}
          onChangeText={v => setInviteForm(p => ({ ...p, phone: v }))}
          keyboardType="phone-pad"
        />
        <TextInput
          style={styles.formInput}
          placeholder="Email address"
          placeholderTextColor="#333"
          value={inviteForm.email}
          onChangeText={v => setInviteForm(p => ({ ...p, email: v }))}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Text style={styles.formWaveLabel}>Assign Wave</Text>
        <View style={styles.formWaveRow}>
          {WAVES.map(w => (
            <TouchableOpacity
              key={w.id}
              style={[styles.formWaveChip, inviteForm.wave === w.id && { backgroundColor: w.color + '22', borderColor: w.color }]}
              onPress={() => setInviteForm(p => ({ ...p, wave: w.id }))}
            >
              <Text style={{ fontSize: 14 }}>{w.icon}</Text>
              <Text style={[styles.formWaveText, inviteForm.wave === w.id && { color: w.color }]}>
                {w.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.formBtns}>
          <TouchableOpacity style={styles.formCancelBtn} onPress={() => setInviteOpen(false)}>
            <Text style={styles.formCancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.formAddBtn} onPress={handleManualAdd}>
            <Text style={styles.formAddText}>Add User</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconWrap}>
            <Text style={{ fontSize: 20 }}>🎟</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>Waitlist</Text>
            <Text style={styles.headerSub}>
              {stats ? `${stats.total.toLocaleString()} total · ${stats.waiting.toLocaleString()} waiting` : 'Loading…'}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setInviteOpen(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* ── Tab bar ── */}
      <View style={styles.tabBar}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tabItem, activeTab === tab.id && styles.tabItemActive]}
            onPress={() => { setActiveTab(tab.id); setSearchText(''); setWaveFilter(0); }}
          >
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.id && styles.tabLabelActive]}>
              {tab.label}
            </Text>
            {activeTab === tab.id && <View style={[styles.tabUnderline, { backgroundColor: ACCENT }]} />}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Tab content ── */}
      {activeTab === 'overview' && <OverviewTab />}
      {activeTab === 'waitlist' && <ListTab status="waiting" />}
      {activeTab === 'invited'  && <ListTab status="invited"  />}

      {/* ── Manual Add Form ── */}
      {inviteOpen && <ManualAddForm />}

      {/* ── Admin Auth Modal ── */}
      <AdminAuthModal
        visible={authVisible}
        onClose={() => { setAuthVisible(false); setActionTarget(null); }}
        onSuccess={(role) => {
          setAuthVisible(false);
          if (actionTarget?.action === '_manualAdd') {
            handleAddAuthSuccess(role);
          } else {
            handleAuthSuccess(role);
          }
        }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root:        { flex: 1, backgroundColor: DARK },
  centerPad:   { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
  loadingText: { color: '#555', marginTop: 10, fontSize: 13 },
  errorText:   { color: '#FF6B6B', textAlign: 'center', marginTop: 20 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop:  Platform.OS === 'android' ? 50 : 58,
    paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  headerLeft:    { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIconWrap:{ width: 42, height: 42, borderRadius: 12, backgroundColor: ACCENT + '22', justifyContent: 'center', alignItems: 'center' },
  headerTitle:   { fontSize: 20, fontWeight: '700', color: '#FFF' },
  headerSub:     { fontSize: 12, color: '#444', marginTop: 2 },
  addBtn:        { backgroundColor: ACCENT + '22', borderWidth: 1, borderColor: ACCENT + '66', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  addBtnText:    { color: ACCENT, fontSize: 13, fontWeight: '700' },

  // Tabs
  tabBar: { flexDirection: 'row', backgroundColor: CARD, borderBottomWidth: 1, borderBottomColor: BORDER },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 11, gap: 3, position: 'relative' },
  tabItemActive: {},
  tabIcon:       { fontSize: 15 },
  tabLabel:      { fontSize: 12, color: '#555', fontWeight: '600' },
  tabLabelActive:{ color: ACCENT },
  tabUnderline:  { position: 'absolute', bottom: 0, left: '20%', right: '20%', height: 2, borderRadius: 1 },

  // Overview
  tabContent:  { padding: 16, paddingBottom: 40 },
  sectionLabel:{ fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: '#444', marginBottom: 10, marginTop: 4 },

  // Stat grid
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 22 },
  statCard: {
    width: '47.5%', backgroundColor: CARD, borderRadius: 14,
    borderWidth: 1, padding: 14, alignItems: 'center', gap: 4,
  },
  statIcon:  { fontSize: 22, marginBottom: 2 },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 11, color: '#555', fontWeight: '600' },

  // Wave row
  waveRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: CARD, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: BORDER, marginBottom: 8,
  },
  waveIconWrap:{ width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  waveIcon:    { fontSize: 18 },
  waveRowTop:  { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  waveLabel:   { fontSize: 14, fontWeight: '700', color: '#EEE' },
  waveCount:   { fontSize: 14, fontWeight: '800' },
  waveDesc:    { fontSize: 11, color: '#444', marginBottom: 6 },
  progressBar: { height: 4, backgroundColor: '#1E1E2E', borderRadius: 2, overflow: 'hidden' },
  progressFill:{ height: 4, borderRadius: 2 },

  // Tip box
  tipBox: {
    flexDirection: 'row', gap: 12, alignItems: 'flex-start',
    backgroundColor: ACCENT + '11', borderRadius: 12,
    borderWidth: 1, borderColor: ACCENT + '33', padding: 14, marginTop: 8,
  },
  tipIcon:  { fontSize: 18, marginTop: 1 },
  tipTitle: { fontSize: 13, fontWeight: '700', color: '#AAA', marginBottom: 4 },
  tipBody:  { fontSize: 12, color: '#555', lineHeight: 18 },

  // List controls
  listControls: { padding: 12, backgroundColor: CARD, borderBottomWidth: 1, borderBottomColor: BORDER },
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: DARK, borderRadius: 10,
    borderWidth: 1, borderColor: BORDER,
    paddingHorizontal: 12, paddingVertical: 8, gap: 8,
  },
  searchIcon:  { fontSize: 14 },
  searchInput: { flex: 1, color: '#EEE', fontSize: 13, paddingVertical: 0 },
  clearX:      { color: '#555', fontSize: 15, paddingHorizontal: 4 },

  // Wave chips
  waveChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1, borderColor: BORDER,
    backgroundColor: CARD,
  },
  waveChipIcon:  { fontSize: 12 },
  waveChipLabel: { fontSize: 11, color: '#555', fontWeight: '600' },

  // Bulk bar
  bulkBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#1A1A2A', paddingHorizontal: 12, paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  bulkCount:     { fontSize: 12, color: '#888', fontWeight: '700', minWidth: 70 },
  bulkAction: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1,
  },
  bulkActionText:{ fontSize: 12, fontWeight: '700' },
  bulkClear:     { padding: 4 },
  bulkClearText: { color: '#555', fontSize: 16 },

  // Select row
  selectRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 14, paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  selectRowBtn:   { fontSize: 12, color: ACCENT, fontWeight: '700' },
  selectRowCount: { marginLeft: 'auto', fontSize: 11, color: '#444' },

  // User card
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: CARD, borderRadius: 14,
    borderWidth: 1, borderColor: BORDER, padding: 12,
  },
  userCardSelected: { borderColor: ACCENT, backgroundColor: ACCENT + '0A' },

  // Checkbox
  checkbox: {
    width: 22, height: 22, borderRadius: 6,
    borderWidth: 2, borderColor: '#333',
    justifyContent: 'center', alignItems: 'center',
  },
  checkboxActive: { backgroundColor: ACCENT, borderColor: ACCENT },
  checkmark:      { color: '#000', fontSize: 13, fontWeight: '900' },

  // Avatar
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    borderWidth: 2, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700' },

  // Card info
  nameRow:   { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  userName:  { fontSize: 14, fontWeight: '700', color: '#EEE', flexShrink: 1 },
  wavePill: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 7, paddingVertical: 2,
    borderRadius: 20, borderWidth: 1,
  },
  wavePillIcon: { fontSize: 10 },
  wavePillText: { fontSize: 10, fontWeight: '700' },
  userContact:  { fontSize: 12, color: '#555', marginBottom: 4 },
  metaRow:      { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  metaText:     { fontSize: 11, color: '#444' },
  refBadge:     { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  refBadgeText: { fontSize: 10, fontWeight: '700' },

  // Single action buttons
  singleActions: { gap: 5, alignItems: 'flex-end' },
  inviteBtn: {
    backgroundColor: ACCENT + '22', borderWidth: 1, borderColor: ACCENT + '55',
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5,
  },
  inviteBtnText: { color: ACCENT, fontSize: 12, fontWeight: '700' },
  requeueBtn: {
    backgroundColor: '#F7A45A22', borderWidth: 1, borderColor: '#F7A45A55',
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5,
  },
  requeueBtnText:{ color: '#F7A45A', fontSize: 12, fontWeight: '700' },
  removeBtn: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: '#FF6B6B22', borderWidth: 1, borderColor: '#FF6B6B44',
    justifyContent: 'center', alignItems: 'center',
  },
  removeBtnText: { color: '#FF6B6B', fontSize: 13, fontWeight: '700' },

  // Empty
  emptyIcon:  { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#444' },

  // Manual add form
  addFormWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
    zIndex: 20,
  },
  addForm: {
    backgroundColor: '#111120',
    borderTopLeftRadius: 22, borderTopRightRadius: 22,
    borderWidth: 1, borderColor: BORDER, borderBottomWidth: 0,
    padding: 22, paddingBottom: Platform.OS === 'ios' ? 38 : 22, gap: 10,
  },
  addFormHandle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: '#333',
    alignSelf: 'center', marginBottom: 10,
  },
  addFormTitle:  { fontSize: 17, fontWeight: '700', color: '#FFF', marginBottom: 4 },
  formInput: {
    backgroundColor: DARK, borderRadius: 10,
    borderWidth: 1, borderColor: BORDER,
    paddingHorizontal: 14, paddingVertical: 12,
    color: '#EEE', fontSize: 14,
  },
  formWaveLabel: { fontSize: 12, color: '#555', fontWeight: '700', letterSpacing: 1, marginTop: 4 },
  formWaveRow:   { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  formWaveChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1, borderColor: BORDER, backgroundColor: CARD,
  },
  formWaveText:  { fontSize: 12, color: '#666', fontWeight: '600' },
  formBtns:      { flexDirection: 'row', gap: 10, marginTop: 4 },
  formCancelBtn: { flex: 1, padding: 13, borderRadius: 10, borderWidth: 1, borderColor: BORDER, alignItems: 'center' },
  formCancelText:{ color: '#666', fontSize: 14, fontWeight: '600' },
  formAddBtn:    { flex: 1, padding: 13, borderRadius: 10, backgroundColor: ACCENT, alignItems: 'center' },
  formAddText:   { color: '#000', fontSize: 14, fontWeight: '800' },
});
