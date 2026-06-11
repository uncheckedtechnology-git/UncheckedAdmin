// src/screens/dashboard/CommunityManager.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, TextInput, ActivityIndicator,
  Alert, ScrollView, Image, Platform,
} from 'react-native';
import { db } from '../../config/firebase';
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc,
  doc, serverTimestamp, query, orderBy, where,
} from 'firebase/firestore';
import AdminAuthModal from '../../components/AdminAuthModal';

// ─── Constants ────────────────────────────────────────────────────────────────
const CATEGORIES = ['All', 'Lifestyle', 'Music', 'Sports', 'Tech', 'Travel', 'Food', 'Social', 'Career'];
const ACCENT     = '#E94560';
const DARK       = '#1A1A2E';

// ─── View states ──────────────────────────────────────────────────────────────
// 'list'    → community list (default)
// 'members' → members panel for a selected community

export default function CommunityManager() {
  // ── Community list state ───────────────────────────────────────────────────
  const [communities,     setCommunities]     = useState([]);
  const [loading,         setLoading]         = useState(true);
  const [adding,          setAdding]          = useState(false);
  const [showAddForm,     setShowAddForm]      = useState(false);
  const [activeCategory,  setActiveCategory]  = useState('All');
  const [newCommunity,    setNewCommunity]     = useState({
    name: '', description: '', category: 'Lifestyle', city: 'Pan India',
  });

  // ── Members panel state ────────────────────────────────────────────────────
  const [view,            setView]            = useState('list');   // 'list' | 'members'
  const [activeCommunity, setActiveCommunity] = useState(null);     // full community object
  const [members,         setMembers]         = useState([]);
  const [loadingMembers,  setLoadingMembers]  = useState(false);
  const [memberSearch,    setMemberSearch]    = useState('');
  const [actionTarget,    setActionTarget]    = useState(null);     // { member, action: 'remove'|'ban' }

  // ── Admin auth ─────────────────────────────────────────────────────────────
  const [authVisible, setAuthVisible] = useState(false);

  // ── Load communities ───────────────────────────────────────────────────────
  useEffect(() => { loadCommunities(); }, []);

  const loadCommunities = async () => {
    setLoading(true);
    try {
      const q    = query(collection(db, 'communities'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setCommunities(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch {
      setCommunities([]);
    } finally {
      setLoading(false);
    }
  };

  // ── Load members for a community ───────────────────────────────────────────
  const loadMembers = useCallback(async (communityId) => {
    setLoadingMembers(true);
    setMembers([]);
    try {
      const snap = await getDocs(
        collection(db, 'communities', communityId, 'members')
      );
      setMembers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      Alert.alert('Error', 'Could not load members: ' + e.message);
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  // ── Open members panel ─────────────────────────────────────────────────────
  const openMembers = (community) => {
    setActiveCommunity(community);
    setMemberSearch('');
    setView('members');
    loadMembers(community.id);
  };

  // ── Add community ──────────────────────────────────────────────────────────
  const addCommunity = async () => {
    if (!newCommunity.name.trim()) {
      Alert.alert('Required', 'Community name is required.');
      return;
    }
    setAdding(true);
    try {
      await addDoc(collection(db, 'communities'), {
        ...newCommunity,
        memberCount: 0,
        isAdminCreated: true,
        isVerifiedCreator: true,
        isActive: true,
        createdAt: serverTimestamp(),
        createdBy: 'admin',
      });
      setNewCommunity({ name: '', description: '', category: 'Lifestyle', city: 'Pan India' });
      setShowAddForm(false);
      Alert.alert('✅ Created', 'Community created successfully.');
      loadCommunities();
    } catch (e) {
      Alert.alert('Error', 'Could not create community: ' + e.message);
    } finally {
      setAdding(false);
    }
  };

  // ── Toggle community active/paused ─────────────────────────────────────────
  const toggleCommunity = async (id, currentStatus) => {
    try {
      await updateDoc(doc(db, 'communities', id), {
        isActive: !currentStatus,
        updatedAt: serverTimestamp(),
      });
      setCommunities(prev =>
        prev.map(c => c.id === id ? { ...c, isActive: !currentStatus } : c)
      );
    } catch {
      Alert.alert('Error', 'Could not update community.');
    }
  };

  // ── Member action — requires admin auth ────────────────────────────────────
  const requestMemberAction = (member, action) => {
    setActionTarget({ member, action });
    setAuthVisible(true);
  };

  const handleAuthSuccess = async (role) => {
    if (!actionTarget) return;
    const { member, action } = actionTarget;
    const memberRef = doc(db, 'communities', activeCommunity.id, 'members', member.id);

    try {
      if (action === 'remove') {
        await deleteDoc(memberRef);
        // Decrement memberCount
        await updateDoc(doc(db, 'communities', activeCommunity.id), {
          memberCount: Math.max(0, (activeCommunity.memberCount || 1) - 1),
          updatedAt: serverTimestamp(),
        });
        setMembers(prev => prev.filter(m => m.id !== member.id));
        setActiveCommunity(prev => ({
          ...prev,
          memberCount: Math.max(0, (prev.memberCount || 1) - 1),
        }));
        Alert.alert('Removed', `${member.displayName || member.id} has been removed.`);

      } else if (action === 'ban') {
        // Mark banned in the member doc + write to a global bans record
        await updateDoc(memberRef, {
          isBanned: true,
          bannedAt: serverTimestamp(),
          bannedBy: role.id,
          bannedByLabel: role.label,
        });
        // Also update global users collection if it exists
        try {
          await updateDoc(doc(db, 'users', member.userId || member.id), {
            [`communityBans.${activeCommunity.id}`]: true,
          });
        } catch { /* user doc may not exist in admin context — safe to swallow */ }

        setMembers(prev =>
          prev.map(m => m.id === member.id ? { ...m, isBanned: true } : m)
        );
        Alert.alert('Banned', `${member.displayName || member.id} has been banned from this community.`);
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setActionTarget(null);
    }
  };

  // ── Filtered lists ─────────────────────────────────────────────────────────
  const filteredCommunities = activeCategory === 'All'
    ? communities
    : communities.filter(c => c.category === activeCategory);

  const filteredMembers = members.filter(m => {
    const q = memberSearch.toLowerCase();
    if (!q) return true;
    return (
      (m.displayName || '').toLowerCase().includes(q) ||
      (m.userId      || '').toLowerCase().includes(q) ||
      (m.id          || '').toLowerCase().includes(q)
    );
  });

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER — MEMBERS PANEL
  // ════════════════════════════════════════════════════════════════════════════
  if (view === 'members') {
    return (
      <View style={styles.wrapper}>
        {/* Members Header */}
        <View style={styles.membersHeader}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setView('list')}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <View style={styles.membersHeaderInfo}>
            <Text style={styles.membersHeaderTitle} numberOfLines={1}>
              {activeCommunity?.name}
            </Text>
            <Text style={styles.membersHeaderSub}>
              {loadingMembers
                ? 'Loading…'
                : `${members.length} member${members.length !== 1 ? 's' : ''}`
              }
            </Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => loadMembers(activeCommunity.id)}>
            <Text style={styles.refreshIcon}>↻</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or user ID…"
            placeholderTextColor="#555"
            value={memberSearch}
            onChangeText={setMemberSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {!!memberSearch && (
            <TouchableOpacity onPress={() => setMemberSearch('')}>
              <Text style={styles.searchClear}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Members List */}
        {loadingMembers ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={ACCENT} />
            <Text style={styles.loadingText}>Loading members…</Text>
          </View>
        ) : filteredMembers.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyIcon}>{memberSearch ? '🔎' : '👤'}</Text>
            <Text style={styles.emptyTitle}>
              {memberSearch ? 'No results found' : 'No Members Yet'}
            </Text>
            <Text style={styles.emptyDesc}>
              {memberSearch ? 'Try a different name or ID' : 'Members will appear here once they join'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredMembers}
            keyExtractor={m => m.id}
            contentContainerStyle={{ padding: 14 }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item: member }) => (
              <View style={[styles.memberCard, member.isBanned && styles.memberCardBanned]}>
                {/* Avatar */}
                <View style={styles.memberAvatarWrap}>
                  {member.photoURL ? (
                    <Image
                      source={{ uri: member.photoURL }}
                      style={styles.memberAvatar}
                    />
                  ) : (
                    <View style={[styles.memberAvatar, styles.memberAvatarFallback]}>
                      <Text style={styles.memberAvatarLetter}>
                        {(member.displayName || member.userId || '?')[0].toUpperCase()}
                      </Text>
                    </View>
                  )}
                  {member.isBanned && (
                    <View style={styles.bannedBadge}>
                      <Text style={styles.bannedBadgeText}>BANNED</Text>
                    </View>
                  )}
                </View>

                {/* Info */}
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName} numberOfLines={1}>
                    {member.displayName || 'Unknown User'}
                  </Text>
                  <Text style={styles.memberId} numberOfLines={1}>
                    ID: {member.userId || member.id}
                  </Text>
                  {member.joinedAt?.seconds && (
                    <Text style={styles.memberJoined}>
                      Joined {new Date(member.joinedAt.seconds * 1000).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </Text>
                  )}
                </View>

                {/* Actions */}
                {!member.isBanned ? (
                  <View style={styles.memberActions}>
                    <TouchableOpacity
                      style={styles.actionBtnRemove}
                      onPress={() => requestMemberAction(member, 'remove')}
                    >
                      <Text style={styles.actionBtnRemoveText}>Remove</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtnBan}
                      onPress={() => requestMemberAction(member, 'ban')}
                    >
                      <Text style={styles.actionBtnBanText}>Ban</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.bannedLabel}>
                    <Text style={styles.bannedLabelText}>Banned</Text>
                  </View>
                )}
              </View>
            )}
          />
        )}

        {/* Admin Auth Modal */}
        <AdminAuthModal
          visible={authVisible}
          onClose={() => { setAuthVisible(false); setActionTarget(null); }}
          onSuccess={(role) => {
            setAuthVisible(false);
            handleAuthSuccess(role);
          }}
        />
      </View>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER — COMMUNITY LIST (original view)
  // ════════════════════════════════════════════════════════════════════════════
  return (
    <View style={styles.wrapper}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Communities</Text>
          <Text style={styles.headerSub}>{communities.length} total communities</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setShowAddForm(!showAddForm)}
        >
          <Text style={styles.addBtnText}>{showAddForm ? '✕ Cancel' : '+ New'}</Text>
        </TouchableOpacity>
      </View>

      {/* Add Form */}
      {showAddForm && (
        <View style={styles.addForm}>
          <Text style={styles.formTitle}>Create New Community</Text>
          <TextInput
            style={styles.input}
            placeholder="Community name *"
            value={newCommunity.name}
            onChangeText={val => setNewCommunity(p => ({ ...p, name: val }))}
            placeholderTextColor="#AAA"
          />
          <TextInput
            style={[styles.input, styles.inputMulti]}
            placeholder="Description"
            value={newCommunity.description}
            onChangeText={val => setNewCommunity(p => ({ ...p, description: val }))}
            multiline
            numberOfLines={2}
            placeholderTextColor="#AAA"
          />
          <View style={styles.formRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Category"
              value={newCommunity.category}
              onChangeText={val => setNewCommunity(p => ({ ...p, category: val }))}
              placeholderTextColor="#AAA"
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="City"
              value={newCommunity.city}
              onChangeText={val => setNewCommunity(p => ({ ...p, city: val }))}
              placeholderTextColor="#AAA"
            />
          </View>
          <TouchableOpacity style={styles.createBtn} onPress={addCommunity} disabled={adding}>
            {adding
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.createBtnText}>Create Community</Text>
            }
          </TouchableOpacity>
        </View>
      )}

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryBar}
        contentContainerStyle={styles.categoryContent}
      >
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.categoryChip, activeCategory === cat && styles.categoryChipActive]}
            onPress={() => setActiveCategory(cat)}
          >
            <Text style={[styles.categoryText, activeCategory === cat && styles.categoryTextActive]}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Community List */}
      {loading ? (
        <ActivityIndicator size="large" color={ACCENT} style={{ marginTop: 40 }} />
      ) : filteredCommunities.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>👥</Text>
          <Text style={styles.emptyTitle}>No Communities Yet</Text>
          <Text style={styles.emptyDesc}>Create your first community above</Text>
        </View>
      ) : (
        <FlatList
          data={filteredCommunities}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => openMembers(item)}
              style={[styles.communityCard, !item.isActive && styles.communityCardInactive]}
            >
              <View style={styles.communityLeft}>
                <View style={styles.communityAvatar}>
                  <Text style={styles.communityAvatarText}>
                    {item.name?.[0]?.toUpperCase() || 'C'}
                  </Text>
                </View>
                <View style={styles.communityInfo}>
                  <Text style={styles.communityName}>{item.name}</Text>
                  <Text style={styles.communityMeta}>
                    {item.category} • {item.city} • {item.memberCount || 0} members
                  </Text>
                  {item.description ? (
                    <Text style={styles.communityDesc} numberOfLines={1}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.communityRight}>
                {/* Members chevron hint */}
                <Text style={styles.membersHint}>👥 Members →</Text>
                {/* Active toggle */}
                <TouchableOpacity
                  style={[
                    styles.statusToggle,
                    { backgroundColor: item.isActive ? '#06D6A020' : '#EEE' },
                  ]}
                  onPress={(e) => {
                    e.stopPropagation?.();
                    toggleCommunity(item.id, item.isActive);
                  }}
                >
                  <Text style={{ color: item.isActive ? '#06D6A0' : '#AAA', fontSize: 12, fontWeight: '700' }}>
                    {item.isActive ? 'Active' : 'Paused'}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  wrapper:              { flex: 1, backgroundColor: '#F0F0F5' },
  center:               { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  loadingText:          { color: '#888', marginTop: 12, fontSize: 14 },

  // ── Community list header ──
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: DARK,
  },
  headerTitle:          { color: '#FFF', fontSize: 18, fontWeight: '700' },
  headerSub:            { color: '#AAA', fontSize: 12, marginTop: 2 },
  addBtn:               { backgroundColor: ACCENT, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  addBtnText:           { color: '#FFF', fontSize: 13, fontWeight: '700' },

  // ── Add form ──
  addForm: {
    backgroundColor: '#FFF',
    padding: 16,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  formTitle:            { fontSize: 14, fontWeight: '700', color: DARK, marginBottom: 4 },
  formRow:              { flexDirection: 'row', gap: 8 },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: DARK,
  },
  inputMulti:           { minHeight: 60, textAlignVertical: 'top' },
  createBtn:            { backgroundColor: ACCENT, borderRadius: 10, padding: 12, alignItems: 'center' },
  createBtnText:        { color: '#FFF', fontSize: 14, fontWeight: '700' },

  // ── Category bar ──
  categoryBar:          { maxHeight: 48, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE' },
  categoryContent:      { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#F0F0F5',
    borderWidth: 1,
    borderColor: '#EEE',
  },
  categoryChipActive:   { backgroundColor: ACCENT, borderColor: ACCENT },
  categoryText:         { fontSize: 12, color: '#666', fontWeight: '600' },
  categoryTextActive:   { color: '#FFF' },

  // ── Empty state ──
  emptyState:           { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
  emptyIcon:            { fontSize: 48, marginBottom: 16 },
  emptyTitle:           { fontSize: 18, fontWeight: '700', color: DARK, marginBottom: 8 },
  emptyDesc:            { fontSize: 14, color: '#AAA' },

  // ── Community card ──
  communityCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  communityCardInactive:{ opacity: 0.5 },
  communityLeft:        { flexDirection: 'row', alignItems: 'center', flex: 1 },
  communityAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#E9456020',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  communityAvatarText:  { color: ACCENT, fontWeight: '700', fontSize: 16 },
  communityInfo:        { flex: 1 },
  communityName:        { fontSize: 14, fontWeight: '700', color: DARK },
  communityMeta:        { fontSize: 11, color: '#AAA', marginTop: 2 },
  communityDesc:        { fontSize: 12, color: '#888', marginTop: 2 },
  communityRight:       { alignItems: 'flex-end', gap: 6 },
  membersHint:          { fontSize: 11, color: '#999' },
  statusToggle: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },

  // ── Members panel header ──
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'android' ? 48 : 56,
    paddingBottom: 14,
    backgroundColor: DARK,
    gap: 10,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#FFFFFF15',
    justifyContent: 'center', alignItems: 'center',
  },
  backArrow:            { color: '#FFF', fontSize: 20, lineHeight: 22 },
  membersHeaderInfo:    { flex: 1 },
  membersHeaderTitle:   { color: '#FFF', fontSize: 17, fontWeight: '700' },
  membersHeaderSub:     { color: '#AAA', fontSize: 12, marginTop: 2 },
  refreshBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#FFFFFF15',
    justifyContent: 'center', alignItems: 'center',
  },
  refreshIcon:          { color: '#FFF', fontSize: 20 },

  // ── Search bar ──
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    gap: 10,
  },
  searchIcon:           { fontSize: 15 },
  searchInput:          { flex: 1, fontSize: 14, color: DARK, paddingVertical: 0 },
  searchClear:          { color: '#AAA', fontSize: 16, paddingHorizontal: 4 },

  // ── Member card ──
  memberCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  memberCardBanned:     { opacity: 0.6, borderWidth: 1, borderColor: '#FFCCCC' },
  memberAvatarWrap:     { position: 'relative', marginRight: 12 },
  memberAvatar:         { width: 46, height: 46, borderRadius: 23 },
  memberAvatarFallback: { backgroundColor: '#F0E6FF', justifyContent: 'center', alignItems: 'center' },
  memberAvatarLetter:   { color: '#7C6AF7', fontSize: 18, fontWeight: '700' },
  bannedBadge: {
    position: 'absolute',
    bottom: -4, right: -4,
    backgroundColor: ACCENT,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  bannedBadgeText:      { color: '#FFF', fontSize: 7, fontWeight: '800', letterSpacing: 0.5 },

  memberInfo:           { flex: 1 },
  memberName:           { fontSize: 14, fontWeight: '700', color: DARK },
  memberId:             { fontSize: 11, color: '#AAA', marginTop: 2, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  memberJoined:         { fontSize: 11, color: '#BBB', marginTop: 2 },

  memberActions:        { gap: 6, alignItems: 'flex-end' },
  actionBtnRemove: {
    backgroundColor: '#FF6B6B15',
    borderWidth: 1,
    borderColor: '#FF6B6B55',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  actionBtnRemoveText:  { color: '#FF6B6B', fontSize: 12, fontWeight: '700' },
  actionBtnBan: {
    backgroundColor: ACCENT + '15',
    borderWidth: 1,
    borderColor: ACCENT + '55',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  actionBtnBanText:     { color: ACCENT, fontSize: 12, fontWeight: '700' },

  bannedLabel:          { paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#FFE5E5', borderRadius: 8 },
  bannedLabelText:      { color: ACCENT, fontSize: 12, fontWeight: '700' },
});