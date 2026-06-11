// src/screens/dashboard/UserManagementPanel.js
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Image,
  ScrollView, Platform, Animated,
} from 'react-native';
import {
  collection, getDocs, getDoc, doc, updateDoc,
  query, where, orderBy, limit,
  startAfter, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import AdminAuthModal from '../../components/AdminAuthModal';

// ─── Constants ────────────────────────────────────────────────────────────────
const ACCENT      = '#7C6AF7';
const DARK        = '#0A0A12';
const CARD_BG     = '#111120';
const BORDER      = '#1E1E30';
const PAGE_SIZE   = 20;

const FILTER_TABS = [
  { id: 'all',      label: 'All Users',  icon: '👥' },
  { id: 'active',   label: 'Active',     icon: '🟢' },
  { id: 'banned',   label: 'Banned',     icon: '🚫' },
  { id: 'verified', label: 'Verified',   icon: '✅' },
  { id: 'flagged',  label: 'Flagged',    icon: '🚩' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getInitials = (name) =>
  (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

const formatDate = (ts) => {
  if (!ts) return '—';
  const d = ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const avatarColor = (id = '') => {
  const colors = ['#7C6AF7','#F75A9E','#4FC6A4','#F7A45A','#5A9EF7','#A78BFA'];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % colors.length;
  return colors[h];
};

// ════════════════════════════════════════════════════════════════════════════
export default function UserManagementPanel() {
  // ── State ─────────────────────────────────────────────────────────────────
  const [users,          setUsers]          = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [loadingMore,    setLoadingMore]    = useState(false);
  const [lastDoc,        setLastDoc]        = useState(null);
  const [hasMore,        setHasMore]        = useState(true);
  const [searchText,     setSearchText]     = useState('');
  const [searchMode,     setSearchMode]     = useState(false);   // true = searching
  const [activeFilter,   setActiveFilter]   = useState('all');
  const [selectedUser,   setSelectedUser]   = useState(null);    // profile drawer
  const [actionTarget,   setActionTarget]   = useState(null);    // { user, action }
  const [authVisible,    setAuthVisible]    = useState(false);
  const [totalCount,     setTotalCount]     = useState(null);
  const searchTimer                         = useRef(null);
  const drawerAnim                          = useRef(new Animated.Value(0)).current;

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    fetchUsers(true);
  }, [activeFilter]);

  // ── Fetch paginated users ─────────────────────────────────────────────────
  const fetchUsers = async (reset = false) => {
    if (reset) {
      setLoading(true);
      setUsers([]);
      setLastDoc(null);
      setHasMore(true);
    } else {
      setLoadingMore(true);
    }

    try {
      let q = query(
        collection(db, 'users'),
        orderBy('createdAt', 'desc'),
        limit(PAGE_SIZE)
      );

      if (activeFilter === 'banned')   q = query(collection(db,'users'), where('isBanned','==',true),    orderBy('createdAt','desc'), limit(PAGE_SIZE));
      if (activeFilter === 'active')   q = query(collection(db,'users'), where('isBanned','==',false),   orderBy('createdAt','desc'), limit(PAGE_SIZE));
      if (activeFilter === 'verified') q = query(collection(db,'users'), where('isVerified','==',true),  orderBy('createdAt','desc'), limit(PAGE_SIZE));
      if (activeFilter === 'flagged')  q = query(collection(db,'users'), where('flagCount','>',0),       orderBy('flagCount','desc'), limit(PAGE_SIZE));

      if (!reset && lastDoc) q = query(q, startAfter(lastDoc));

      const snap = await getDocs(q);
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      setUsers(prev => reset ? docs : [...prev, ...docs]);
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // ── Search (debounced, 400ms) ─────────────────────────────────────────────
  const handleSearchChange = (text) => {
    setSearchText(text);
    clearTimeout(searchTimer.current);
    if (!text.trim()) {
      setSearchMode(false);
      return;
    }
    searchTimer.current = setTimeout(() => doSearch(text.trim()), 400);
  };

  const doSearch = async (term) => {
    setLoading(true);
    setSearchMode(true);
    setUsers([]);
    try {
      const results = [];
      const seen    = new Set();

      const addDocs = (snap) =>
        snap.docs.forEach(d => {
          if (!seen.has(d.id)) { seen.add(d.id); results.push({ id: d.id, ...d.data() }); }
        });

      // 1. Exact user ID lookup
      const directSnap = await getDoc(doc(db, 'users', term));
      if (directSnap.exists()) {
        seen.add(directSnap.id);
        results.push({ id: directSnap.id, ...directSnap.data() });
      }

      // 2. displayName prefix search (Firestore range trick)
      const nameEnd = term.slice(0, -1) + String.fromCharCode(term.charCodeAt(term.length - 1) + 1);
      const nameQ = query(
        collection(db, 'users'),
        where('displayName', '>=', term),
        where('displayName', '<',  nameEnd),
        limit(15)
      );
      addDocs(await getDocs(nameQ));

      // 3. phoneNumber / email exact match
      const phoneQ = query(collection(db,'users'), where('phoneNumber','==', term), limit(5));
      addDocs(await getDocs(phoneQ));
      const emailQ = query(collection(db,'users'), where('email','==', term.toLowerCase()), limit(5));
      addDocs(await getDocs(emailQ));

      // 4. uniqueId field exact match
      const uidQ = query(collection(db,'users'), where('uniqueId','==', term), limit(5));
      addDocs(await getDocs(uidQ));

      setUsers(results);
      setHasMore(false);
    } catch (e) {
      Alert.alert('Search Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchText('');
    setSearchMode(false);
    fetchUsers(true);
  };

  // ── Open profile drawer ───────────────────────────────────────────────────
  const openProfile = (user) => {
    setSelectedUser(user);
    Animated.spring(drawerAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 12 }).start();
  };

  const closeProfile = () => {
    Animated.timing(drawerAnim, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => {
      setSelectedUser(null);
    });
  };

  // ── Trigger action (ban / unban / clear flags) ────────────────────────────
  const requestAction = (user, action) => {
    setActionTarget({ user, action });
    setAuthVisible(true);
  };

  const handleAuthSuccess = async (role) => {
    if (!actionTarget) return;
    const { user, action } = actionTarget;
    const ref = doc(db, 'users', user.id);

    try {
      if (action === 'ban') {
        await updateDoc(ref, {
          isBanned:       true,
          bannedAt:       serverTimestamp(),
          bannedBy:       role.id,
          bannedByLabel:  role.label,
        });
        const updated = { ...user, isBanned: true };
        setUsers(prev => prev.map(u => u.id === user.id ? updated : u));
        if (selectedUser?.id === user.id) setSelectedUser(updated);
        Alert.alert('Banned ✓', `${user.displayName || user.id} has been banned.`);

      } else if (action === 'unban') {
        await updateDoc(ref, {
          isBanned:       false,
          unbannedAt:     serverTimestamp(),
          unbannedBy:     role.id,
          unbannedByLabel: role.label,
        });
        const updated = { ...user, isBanned: false };
        setUsers(prev => prev.map(u => u.id === user.id ? updated : u));
        if (selectedUser?.id === user.id) setSelectedUser(updated);
        Alert.alert('Unbanned ✓', `${user.displayName || user.id} has been unbanned.`);

      } else if (action === 'clearFlags') {
        await updateDoc(ref, { flagCount: 0, flags: [] });
        const updated = { ...user, flagCount: 0, flags: [] };
        setUsers(prev => prev.map(u => u.id === user.id ? updated : u));
        if (selectedUser?.id === user.id) setSelectedUser(updated);
        Alert.alert('Cleared ✓', 'Flag count reset to 0.');
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setActionTarget(null);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // SUB-COMPONENTS
  // ─────────────────────────────────────────────────────────────────────────

  const UserCard = ({ item }) => {
    const color = avatarColor(item.id);
    const isBanned  = item.isBanned;
    const flagCount = item.flagCount || 0;

    return (
      <TouchableOpacity
        style={[styles.userCard, isBanned && styles.userCardBanned]}
        onPress={() => openProfile(item)}
        activeOpacity={0.78}
      >
        {/* Avatar */}
        <View style={[styles.avatarWrap, { backgroundColor: color + '22', borderColor: color + '55' }]}>
          {item.photoURL
            ? <Image source={{ uri: item.photoURL }} style={styles.avatar} />
            : <Text style={[styles.avatarText, { color }]}>{getInitials(item.displayName)}</Text>
          }
          {isBanned && <View style={styles.bannedDot} />}
        </View>

        {/* Info */}
        <View style={styles.userInfo}>
          <View style={styles.userNameRow}>
            <Text style={styles.userName} numberOfLines={1}>
              {item.displayName || 'Unnamed User'}
            </Text>
            {item.isVerified && <Text style={styles.verifiedBadge}>✅</Text>}
            {flagCount > 0 && (
              <View style={styles.flagBadge}>
                <Text style={styles.flagBadgeText}>🚩 {flagCount}</Text>
              </View>
            )}
          </View>
          <Text style={styles.userId} numberOfLines={1}>
            {item.uniqueId || item.id}
          </Text>
          <View style={styles.userMetaRow}>
            {item.gender && (
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>{item.gender}</Text>
              </View>
            )}
            {item.city && (
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>📍 {item.city}</Text>
              </View>
            )}
            <Text style={styles.userDate}>Joined {formatDate(item.createdAt)}</Text>
          </View>
        </View>

        {/* Status pill */}
        <View style={[styles.statusPill, isBanned ? styles.pillBanned : styles.pillActive]}>
          <Text style={[styles.statusPillText, isBanned ? styles.pillTextBanned : styles.pillTextActive]}>
            {isBanned ? 'Banned' : 'Active'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // ── Profile Drawer ─────────────────────────────────────────────────────────
  const ProfileDrawer = () => {
    if (!selectedUser) return null;
    const u     = selectedUser;
    const color = avatarColor(u.id);

    const translateY = drawerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [700, 0],
    });

    return (
      <Animated.View style={[styles.drawer, { transform: [{ translateY }] }]}>
        {/* Drawer handle */}
        <View style={styles.drawerHandle} />

        {/* Close */}
        <TouchableOpacity style={styles.drawerClose} onPress={closeProfile}>
          <Text style={styles.drawerCloseText}>✕</Text>
        </TouchableOpacity>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingTop: 8 }}>
          {/* Avatar + name */}
          <View style={styles.drawerProfile}>
            <View style={[styles.drawerAvatar, { backgroundColor: color + '22', borderColor: color }]}>
              {u.photoURL
                ? <Image source={{ uri: u.photoURL }} style={styles.drawerAvatarImg} />
                : <Text style={[styles.drawerAvatarText, { color }]}>{getInitials(u.displayName)}</Text>
              }
            </View>
            <Text style={styles.drawerName}>{u.displayName || 'Unnamed User'}</Text>
            <Text style={styles.drawerUid}>{u.uniqueId || u.id}</Text>

            {/* Status chips */}
            <View style={styles.drawerChips}>
              <View style={[styles.drawerChip, u.isBanned ? styles.chipBanned : styles.chipActive]}>
                <Text style={[styles.drawerChipText, u.isBanned ? { color: '#FF6B6B' } : { color: '#4FC6A4' }]}>
                  {u.isBanned ? '🚫 Banned' : '🟢 Active'}
                </Text>
              </View>
              {u.isVerified && (
                <View style={[styles.drawerChip, styles.chipVerified]}>
                  <Text style={[styles.drawerChipText, { color: ACCENT }]}>✅ Verified</Text>
                </View>
              )}
              {(u.flagCount || 0) > 0 && (
                <View style={[styles.drawerChip, styles.chipFlagged]}>
                  <Text style={[styles.drawerChipText, { color: '#F7A45A' }]}>🚩 {u.flagCount} flags</Text>
                </View>
              )}
            </View>
          </View>

          {/* Info rows */}
          <View style={styles.infoBlock}>
            {[
              ['User ID',    u.id],
              ['Unique ID',  u.uniqueId    || '—'],
              ['Phone',      u.phoneNumber || '—'],
              ['Email',      u.email       || '—'],
              ['Gender',     u.gender      || '—'],
              ['Age',        u.age         ? `${u.age} yrs` : '—'],
              ['City',       u.city        || '—'],
              ['Stage Name', u.stageName   || '—'],
              ['Mode',       u.activeMode  || 'Dating'],
              ['Joined',     formatDate(u.createdAt)],
              ['Last Active',formatDate(u.lastActiveAt)],
              ['Matches',    u.matchCount  ?? '—'],
              ['Reports Filed', u.reportCount ?? '—'],
            ].map(([label, value]) => (
              <View key={label} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue} numberOfLines={1}>{String(value)}</Text>
              </View>
            ))}
          </View>

          {/* Ban history */}
          {u.bannedAt && (
            <View style={styles.banHistoryBox}>
              <Text style={styles.banHistoryTitle}>Ban Record</Text>
              <Text style={styles.banHistoryRow}>Banned on: {formatDate(u.bannedAt)}</Text>
              {u.bannedByLabel && (
                <Text style={styles.banHistoryRow}>Banned by: {u.bannedByLabel}</Text>
              )}
              {u.unbannedAt && (
                <Text style={styles.banHistoryRow}>Unbanned on: {formatDate(u.unbannedAt)}</Text>
              )}
            </View>
          )}

          {/* Action buttons */}
          <View style={styles.drawerActions}>
            {!u.isBanned ? (
              <TouchableOpacity
                style={styles.btnBan}
                onPress={() => requestAction(u, 'ban')}
              >
                <Text style={styles.btnBanText}>🚫  Ban This User</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.btnUnban}
                onPress={() => requestAction(u, 'unban')}
              >
                <Text style={styles.btnUnbanText}>✅  Lift Ban</Text>
              </TouchableOpacity>
            )}

            {(u.flagCount || 0) > 0 && (
              <TouchableOpacity
                style={styles.btnClearFlags}
                onPress={() => requestAction(u, 'clearFlags')}
              >
                <Text style={styles.btnClearFlagsText}>🚩  Clear All Flags</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </Animated.View>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>User Management</Text>
          <Text style={styles.headerSub}>
            {searchMode
              ? `${users.length} result${users.length !== 1 ? 's' : ''} for "${searchText}"`
              : `${users.length}${hasMore ? '+' : ''} users loaded`
            }
          </Text>
        </View>
      </View>

      {/* ── Search Bar ── */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Name, user ID, phone, email, unique ID…"
            placeholderTextColor="#444"
            value={searchText}
            onChangeText={handleSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => searchText.trim() && doSearch(searchText.trim())}
          />
          {!!searchText && (
            <TouchableOpacity onPress={clearSearch} style={styles.clearBtn}>
              <Text style={styles.clearBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Filter Tabs ── */}
      {!searchMode && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterBar}
          contentContainerStyle={styles.filterContent}
        >
          {FILTER_TABS.map(tab => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.filterTab, activeFilter === tab.id && styles.filterTabActive]}
              onPress={() => setActiveFilter(tab.id)}
            >
              <Text style={styles.filterIcon}>{tab.icon}</Text>
              <Text style={[styles.filterLabel, activeFilter === tab.id && styles.filterLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* ── User List ── */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={ACCENT} />
          <Text style={styles.loadingText}>
            {searchMode ? 'Searching…' : 'Loading users…'}
          </Text>
        </View>
      ) : users.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>{searchMode ? '🔎' : '👥'}</Text>
          <Text style={styles.emptyTitle}>
            {searchMode ? 'No results found' : 'No users found'}
          </Text>
          <Text style={styles.emptySub}>
            {searchMode ? 'Try a different name, ID, or phone number' : 'Users will appear here once they sign up'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={u => u.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => <UserCard item={item} />}
          onEndReached={() => {
            if (!searchMode && hasMore && !loadingMore) fetchUsers(false);
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <View style={{ paddingVertical: 20 }}>
                <ActivityIndicator color={ACCENT} />
              </View>
            ) : !hasMore && users.length > 0 ? (
              <Text style={styles.endText}>— {users.length} users loaded —</Text>
            ) : null
          }
        />
      )}

      {/* ── Profile Drawer Backdrop ── */}
      {selectedUser && (
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={closeProfile}
        />
      )}

      {/* ── Profile Drawer ── */}
      <ProfileDrawer />

      {/* ── Admin Auth Modal ── */}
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

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root:             { flex: 1, backgroundColor: DARK },
  center:           { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 60 },
  loadingText:      { color: '#555', marginTop: 12, fontSize: 14 },

  // Header
  header: {
    paddingHorizontal: 18,
    paddingTop:  Platform.OS === 'android' ? 50 : 58,
    paddingBottom: 14,
    backgroundColor: DARK,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  headerTitle:  { fontSize: 22, fontWeight: '700', color: '#FFF', letterSpacing: 0.2 },
  headerSub:    { fontSize: 12, color: '#444', marginTop: 3 },

  // Search
  searchContainer: {
    paddingHorizontal: 14,
    paddingVertical:   10,
    backgroundColor:   DARK,
  },
  searchBar: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: '#111120',
    borderRadius:    12,
    borderWidth:     1,
    borderColor:     BORDER,
    paddingHorizontal: 14,
    paddingVertical:   10,
    gap:             10,
  },
  searchIcon:  { fontSize: 15 },
  searchInput: { flex: 1, color: '#FFF', fontSize: 14, paddingVertical: 0 },
  clearBtn:    { padding: 4 },
  clearBtnText:{ color: '#555', fontSize: 16 },

  // Filter tabs
  filterBar:    { maxHeight: 48, borderBottomWidth: 1, borderBottomColor: BORDER },
  filterContent:{ paddingHorizontal: 12, paddingVertical: 8, gap: 8, alignItems: 'center' },
  filterTab: {
    flexDirection:   'row',
    alignItems:      'center',
    paddingHorizontal: 12,
    paddingVertical:   5,
    borderRadius:    20,
    borderWidth:     1,
    borderColor:     BORDER,
    gap:             5,
    backgroundColor: CARD_BG,
  },
  filterTabActive: { borderColor: ACCENT, backgroundColor: ACCENT + '22' },
  filterIcon:      { fontSize: 13 },
  filterLabel:     { fontSize: 12, color: '#555', fontWeight: '600' },
  filterLabelActive: { color: ACCENT },

  // User card
  userCard: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: CARD_BG,
    borderRadius:    14,
    padding:         13,
    borderWidth:     1,
    borderColor:     BORDER,
    gap:             12,
  },
  userCardBanned: { borderColor: '#FF6B6B33', backgroundColor: '#1A0A0A' },

  // Avatar
  avatarWrap: {
    width: 46, height: 46, borderRadius: 23,
    borderWidth: 2,
    justifyContent: 'center', alignItems: 'center',
    position: 'relative',
  },
  avatar:       { width: 42, height: 42, borderRadius: 21 },
  avatarText:   { fontSize: 16, fontWeight: '700' },
  bannedDot: {
    position: 'absolute', bottom: -1, right: -1,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: '#FF6B6B',
    borderWidth: 2, borderColor: CARD_BG,
    justifyContent: 'center', alignItems: 'center',
  },

  // User info
  userInfo:     { flex: 1, gap: 3 },
  userNameRow:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  userName:     { fontSize: 14, fontWeight: '700', color: '#EEE', flexShrink: 1 },
  verifiedBadge:{ fontSize: 12 },
  flagBadge: {
    backgroundColor: '#F7A45A22',
    borderRadius: 8,
    paddingHorizontal: 6, paddingVertical: 1,
    borderWidth: 1, borderColor: '#F7A45A44',
  },
  flagBadgeText: { fontSize: 10, color: '#F7A45A', fontWeight: '700' },
  userId:       { fontSize: 11, color: '#444', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  userMetaRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignItems: 'center', marginTop: 2 },
  metaChip: {
    backgroundColor: '#1E1E30',
    borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  metaChipText: { fontSize: 10, color: '#666' },
  userDate:     { fontSize: 10, color: '#444' },

  // Status pill
  statusPill: {
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1,
  },
  pillActive:       { backgroundColor: '#4FC6A422', borderColor: '#4FC6A444' },
  pillBanned:       { backgroundColor: '#FF6B6B22', borderColor: '#FF6B6B44' },
  statusPillText:   { fontSize: 11, fontWeight: '700' },
  pillTextActive:   { color: '#4FC6A4' },
  pillTextBanned:   { color: '#FF6B6B' },

  // Empty
  emptyIcon:  { fontSize: 48, marginBottom: 14 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 6 },
  emptySub:   { fontSize: 13, color: '#444', textAlign: 'center', paddingHorizontal: 30 },
  endText:    { textAlign: 'center', color: '#333', fontSize: 12, paddingVertical: 16 },

  // Backdrop
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    zIndex: 10,
  },

  // Drawer
  drawer: {
    position:         'absolute',
    bottom:           0, left: 0, right: 0,
    backgroundColor:  '#111120',
    borderTopLeftRadius:  22,
    borderTopRightRadius: 22,
    borderWidth:      1,
    borderColor:      BORDER,
    borderBottomWidth: 0,
    zIndex:           11,
    maxHeight:        '88%',
  },
  drawerHandle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: '#333',
    alignSelf: 'center', marginTop: 12, marginBottom: 4,
  },
  drawerClose: {
    position: 'absolute', top: 14, right: 16,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#1E1E30',
    justifyContent: 'center', alignItems: 'center',
    zIndex: 1,
  },
  drawerCloseText: { color: '#888', fontSize: 14 },

  // Drawer profile section
  drawerProfile:    { alignItems: 'center', paddingBottom: 20 },
  drawerAvatar: {
    width: 72, height: 72, borderRadius: 36,
    borderWidth: 2,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 12,
  },
  drawerAvatarImg:  { width: 68, height: 68, borderRadius: 34 },
  drawerAvatarText: { fontSize: 26, fontWeight: '700' },
  drawerName:       { fontSize: 20, fontWeight: '700', color: '#FFF', marginBottom: 4 },
  drawerUid:        { fontSize: 12, color: '#444', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', marginBottom: 12 },
  drawerChips:      { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  drawerChip: {
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1,
  },
  drawerChipText:   { fontSize: 12, fontWeight: '600' },
  chipActive:       { backgroundColor: '#4FC6A422', borderColor: '#4FC6A444' },
  chipBanned:       { backgroundColor: '#FF6B6B22', borderColor: '#FF6B6B44' },
  chipVerified:     { backgroundColor: ACCENT + '22', borderColor: ACCENT + '44' },
  chipFlagged:      { backgroundColor: '#F7A45A22', borderColor: '#F7A45A44' },

  // Info block
  infoBlock: {
    backgroundColor: '#0D0D1A',
    borderRadius:    14,
    borderWidth:     1,
    borderColor:     BORDER,
    overflow:        'hidden',
    marginBottom:    16,
  },
  infoRow: {
    flexDirection:   'row',
    paddingHorizontal: 16, paddingVertical: 11,
    borderBottomWidth: 1, borderBottomColor: BORDER,
    alignItems:      'center',
  },
  infoLabel:  { width: 110, fontSize: 12, color: '#555', fontWeight: '600' },
  infoValue:  { flex: 1, fontSize: 13, color: '#CCC', textAlign: 'right' },

  // Ban history
  banHistoryBox: {
    backgroundColor: '#FF6B6B11',
    borderRadius:    12,
    borderWidth:     1,
    borderColor:     '#FF6B6B33',
    padding:         14,
    marginBottom:    16,
    gap:             4,
  },
  banHistoryTitle: { fontSize: 11, color: '#FF6B6B', fontWeight: '800', letterSpacing: 1, marginBottom: 4 },
  banHistoryRow:   { fontSize: 12, color: '#CC8888' },

  // Drawer action buttons
  drawerActions:    { gap: 10 },
  btnBan: {
    backgroundColor: '#FF6B6B22',
    borderWidth:     1, borderColor: '#FF6B6B55',
    borderRadius:    12, padding: 14, alignItems: 'center',
  },
  btnBanText:       { color: '#FF6B6B', fontSize: 15, fontWeight: '700' },
  btnUnban: {
    backgroundColor: '#4FC6A422',
    borderWidth:     1, borderColor: '#4FC6A455',
    borderRadius:    12, padding: 14, alignItems: 'center',
  },
  btnUnbanText:     { color: '#4FC6A4', fontSize: 15, fontWeight: '700' },
  btnClearFlags: {
    backgroundColor: '#F7A45A22',
    borderWidth:     1, borderColor: '#F7A45A55',
    borderRadius:    12, padding: 14, alignItems: 'center',
  },
  btnClearFlagsText:{ color: '#F7A45A', fontSize: 15, fontWeight: '700' },
});