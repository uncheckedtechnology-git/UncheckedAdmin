// src/screens/dashboard/ReelsConfig.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, FlatList,
  Switch, Platform, Image,
} from 'react-native';
import {
  doc, getDoc, setDoc, collection, addDoc, getDocs,
  query, orderBy, limit, serverTimestamp, updateDoc, deleteDoc,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import AdminAuthModal from '../../components/AdminAuthModal';

// ─── Constants ────────────────────────────────────────────────────────────────
const ACCENT  = '#F75A9E';
const DARK    = '#0A0A12';
const CARD    = '#111120';
const BORDER  = '#1E1E2E';

const TABS = [
  { id: 'settings',  label: 'Settings',  icon: '⚙️' },
  { id: 'hashtags',  label: 'Hashtags',  icon: '#️⃣' },
  { id: 'import',    label: 'Import',    icon: '📥' },
];

const PLATFORMS = [
  { id: 'youtube',   label: 'YouTube',   icon: '▶️',  color: '#FF0000' },
  { id: 'instagram', label: 'Instagram', icon: '📸',  color: '#E1306C' },
  { id: 'tiktok',    label: 'TikTok',    icon: '🎵',  color: '#69C9D0' },
];

const CATEGORIES = [
  'Dating', 'Relationships', 'Lifestyle', 'Wellness',
  'Humor', 'Fashion', 'Travel', 'Music', 'Motivation', 'Other',
];

// ─── Default Config ───────────────────────────────────────────────────────────
const DEFAULT_CONFIG = {
  // Core
  reelsEnabled:               true,
  channelCreationEnabled:     true,
  autoApproveUserSubmissions: false,   // false = admin queue

  // Feed algorithm
  feedOrder:             'following_first', // following_first | trending | chronological | random
  maxRewatchesPerSession: 3,
  preloadCount:           3,
  watchedThresholdPct:    80,              // % watched = "seen"
  maxReelsPerSession:     50,

  // Engagement
  likesEnabled:      true,
  commentsEnabled:   true,
  bookmarkEnabled:   true,
  subscribeEnabled:  true,
  reportEnabled:     true,
  emojiReactEnabled: false,

  // Sharing
  shareToChat:        true,
  shareToOwnChannel:  true,
  externalShare:      true,
  downloadEnabled:    false,
  watermarkOnDownload: true,

  // Comments
  commentLikesEnabled:  true,
  commentReplies:       true,
  maxCommentLength:     200,
  commentModeration:    'soft',   // off | soft | strict
  pinnedComments:       true,

  // Discovery
  reelsSearchable:   true,
  trendingSection:   true,
  featuredSection:   true,
  searchByHashtag:   true,
  searchByAudio:     false,

  // Moderation
  nsfwFilter:           true,
  nsfwSensitivity:      'medium',  // low | medium | strict
  autoHideAfterReports: 5,
  ageGateEnabled:       false,
};

const DEFAULT_HASHTAGS = {
  youtube:   ['unchecked', 'uncheckedapp', 'uncheckeddate'],
  instagram: ['unchecked', 'uncheckedapp'],
  tiktok:    ['unchecked'],
  blacklist: [],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const detectPlatform = (url = '') => {
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
  if (url.includes('instagram.com'))  return 'instagram';
  if (url.includes('tiktok.com'))     return 'tiktok';
  return 'other';
};

const getYouTubeId = (url = '') => {
  const m = url.match(
    /(?:youtu\.be\/|youtube\.com(?:\/embed\/|\/v\/|\/watch\?v=|\/shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
};

const getTikTokId = (url = '') => {
  const m = url.match(/\/video\/(\d+)/);
  return m ? m[1] : null;
};

const buildEmbedUrl = (platform, url) => {
  if (platform === 'youtube') {
    const id = getYouTubeId(url);
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (platform === 'tiktok') {
    const id = getTikTokId(url);
    return id ? `https://www.tiktok.com/embed/v2/${id}` : null;
  }
  if (platform === 'instagram') {
    // Extract shortcode — works for /p/ and /reel/
    const m = url.match(/instagram\.com\/(?:p|reel)\/([A-Za-z0-9_-]+)/);
    return m ? `https://www.instagram.com/p/${m[1]}/embed/` : null;
  }
  return null;
};

const fetchOEmbed = async (url, platform) => {
  try {
    if (platform === 'youtube') {
      const res  = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
      );
      const data = await res.json();
      return { title: data.title, author: data.author_name, thumbnail: data.thumbnail_url };
    }
    if (platform === 'tiktok') {
      const res  = await fetch(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`
      );
      const data = await res.json();
      return { title: data.title, author: data.author_name, thumbnail: data.thumbnail_url };
    }
    // Instagram oEmbed requires auth — return placeholder
    if (platform === 'instagram') {
      return { title: '', author: '', thumbnail: null, needsManual: true };
    }
  } catch {
    return null;
  }
};

// ════════════════════════════════════════════════════════════════════════════
export default function ReelsConfig() {
  const [activeTab,    setActiveTab]    = useState('settings');
  const [config,       setConfig]       = useState(DEFAULT_CONFIG);
  const [savedConfig,  setSavedConfig]  = useState(DEFAULT_CONFIG);
  const [hashtags,     setHashtags]     = useState(DEFAULT_HASHTAGS);
  const [savedHashtags,setSavedHashtags]= useState(DEFAULT_HASHTAGS);
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [authVisible,  setAuthVisible]  = useState(false);
  const [pendingAction,setPendingAction]= useState(null); // 'settings'|'hashtags'|'import'
  const [imports,      setImports]      = useState([]);
  const [loadingImports,setLoadingImports] = useState(false);

  const hasPendingSettings  = JSON.stringify(config)   !== JSON.stringify(savedConfig);
  const hasPendingHashtags  = JSON.stringify(hashtags) !== JSON.stringify(savedHashtags);

  // ── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'reelsConfig'));
        if (snap.exists()) {
          const d = snap.data();
          const cfg = { ...DEFAULT_CONFIG,   ...d.settings  };
          const hsh = { ...DEFAULT_HASHTAGS, ...d.hashtags  };
          setConfig(cfg);   setSavedConfig(cfg);
          setHashtags(hsh); setSavedHashtags(hsh);
        }
      } catch (e) { Alert.alert('Load Error', e.message); }
      finally     { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    if (activeTab === 'import') loadImports();
  }, [activeTab]);

  const loadImports = async () => {
    setLoadingImports(true);
    try {
      const q    = query(collection(db, 'reels'), orderBy('addedAt', 'desc'), limit(30));
      const snap = await getDocs(q);
      setImports(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch { setImports([]); }
    finally  { setLoadingImports(false); }
  };

  // ── Save ──────────────────────────────────────────────────────────────────
  const triggerSave = (action) => {
    setPendingAction(action);
    setAuthVisible(true);
  };

  const handleAuthSuccess = async (role) => {
    setSaving(true);
    try {
      if (pendingAction === 'settings') {
        await setDoc(doc(db, 'config', 'reelsConfig'), {
          settings:       config,
          hashtags:       hashtags,
          updatedBy:      role.id,
          updatedByLabel: role.label,
          updatedAt:      serverTimestamp(),
        }, { merge: true });
        setSavedConfig({ ...config });
        Alert.alert('Saved ✓', 'Reels settings updated.');

      } else if (pendingAction === 'hashtags') {
        await setDoc(doc(db, 'config', 'reelsConfig'), {
          hashtags:       hashtags,
          updatedBy:      role.id,
          updatedByLabel: role.label,
          updatedAt:      serverTimestamp(),
        }, { merge: true });
        setSavedHashtags({ ...hashtags });
        Alert.alert('Saved ✓', 'Hashtag lists updated.');

      } else if (pendingAction === 'import' && pendingImportPayload.current) {
        await addDoc(collection(db, 'reels'), {
          ...pendingImportPayload.current,
          addedBy:      role.id,
          addedByLabel: role.label,
          addedAt:      serverTimestamp(),
          viewCount:    0,
          likeCount:    0,
          status:       'active',
        });
        Alert.alert('Imported ✓', 'Reel added to the app.');
        pendingImportPayload.current = null;
        setImportPreview(null);
        setImportUrl('');
        loadImports();
      }
    } catch (e) {
      Alert.alert('Save Error', e.message);
    } finally {
      setSaving(false);
      setPendingAction(null);
    }
  };

  // ── Import state ──────────────────────────────────────────────────────────
  const [importUrl,     setImportUrl]     = useState('');
  const [importPreview, setImportPreview] = useState(null);
  const [fetching,      setFetching]      = useState(false);
  const [manualTitle,   setManualTitle]   = useState('');
  const [manualAuthor,  setManualAuthor]  = useState('');
  const [importCategory,setImportCategory]= useState('Dating');
  const pendingImportPayload = useRef(null);

  const handleFetch = async () => {
    if (!importUrl.trim()) return;
    const platform = detectPlatform(importUrl);
    if (platform === 'other') {
      Alert.alert('Unsupported', 'Only YouTube, Instagram, and TikTok URLs are supported.');
      return;
    }
    setFetching(true);
    setImportPreview(null);
    setManualTitle('');
    setManualAuthor('');
    try {
      const meta     = await fetchOEmbed(importUrl.trim(), platform);
      const embedUrl = buildEmbedUrl(platform, importUrl.trim());
      setImportPreview({ platform, embedUrl, originalUrl: importUrl.trim(), ...meta });
      if (meta?.title)  setManualTitle(meta.title);
      if (meta?.author) setManualAuthor(meta.author);
    } catch {
      Alert.alert('Fetch Failed', 'Could not fetch reel metadata. Fill in the title manually.');
      setImportPreview({ platform, embedUrl: buildEmbedUrl(platform, importUrl.trim()), originalUrl: importUrl.trim(), needsManual: true, thumbnail: null });
    } finally { setFetching(false); }
  };

  const handleConfirmImport = () => {
    if (!importPreview) return;
    if (!manualTitle.trim()) { Alert.alert('Required', 'Add a title before importing.'); return; }
    pendingImportPayload.current = {
      title:       manualTitle.trim(),
      author:      manualAuthor.trim(),
      platform:    importPreview.platform,
      embedUrl:    importPreview.embedUrl,
      originalUrl: importPreview.originalUrl,
      thumbnail:   importPreview.thumbnail || null,
      category:    importCategory,
      source:      'admin_import',
    };
    triggerSave('import');
  };

  const toggleReelStatus = async (reel) => {
    const newStatus = reel.status === 'active' ? 'hidden' : 'active';
    try {
      await updateDoc(doc(db, 'reels', reel.id), { status: newStatus });
      setImports(prev => prev.map(r => r.id === reel.id ? { ...r, status: newStatus } : r));
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const deleteReel = (reel) => {
    Alert.alert('Delete Reel', `Remove "${reel.title}" from the app?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deleteDoc(doc(db, 'reels', reel.id));
          setImports(prev => prev.filter(r => r.id !== reel.id));
        } catch (e) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const set = (k, v) => setConfig(p => ({ ...p, [k]: v }));

  // ─────────────────────────────────────────────────────────────────────────
  // REUSABLE UI BITS
  // ─────────────────────────────────────────────────────────────────────────
  const SLabel  = ({ t }) => <Text style={styles.sLabel}>{t}</Text>;
  const Divider = () => <View style={styles.divider} />;

  const ToggleRow = ({ icon, label, sub, val, onCh, color = ACCENT }) => (
    <View style={styles.toggleRow}>
      <View style={styles.toggleLeft}>
        {!!icon && <Text style={styles.toggleIcon}>{icon}</Text>}
        <View style={{ flex: 1 }}>
          <Text style={styles.toggleLabel}>{label}</Text>
          {!!sub && <Text style={styles.toggleSub}>{sub}</Text>}
        </View>
      </View>
      <Switch value={val} onValueChange={onCh}
        trackColor={{ false: '#1E1E2E', true: color + '55' }}
        thumbColor={val ? color : '#444'}
        ios_backgroundColor="#1E1E2E" />
    </View>
  );

  const OptionRow = ({ label, sub, options, value, onSelect, colors }) => (
    <View style={styles.optionRow}>
      <Text style={styles.optionLabel}>{label}</Text>
      {!!sub && <Text style={styles.optionSub}>{sub}</Text>}
      <View style={styles.pillRow}>
        {options.map((o, i) => {
          const c = colors ? colors[i] : ACCENT;
          return (
            <TouchableOpacity key={o.val}
              style={[styles.pill, value === o.val && { backgroundColor: c + '22', borderColor: c }]}
              onPress={() => onSelect(o.val)}>
              <Text style={[styles.pillText, value === o.val && { color: c }]}>{o.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const StepRow = ({ label, sub, value, onInc, onDec, min = 0, max = 100, unit = '' }) => (
    <View style={styles.stepRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepLabel}>{label}</Text>
        {!!sub && <Text style={styles.stepSub}>{sub}</Text>}
      </View>
      <View style={styles.stepper}>
        <TouchableOpacity style={styles.stepBtn} onPress={onDec} disabled={value <= min}>
          <Text style={[styles.stepBtnText, value <= min && { color: '#333' }]}>−</Text>
        </TouchableOpacity>
        <Text style={styles.stepValue}>{value}{unit}</Text>
        <TouchableOpacity style={styles.stepBtn} onPress={onInc} disabled={value >= max}>
          <Text style={[styles.stepBtnText, value >= max && { color: '#333' }]}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // TAB: SETTINGS
  // ─────────────────────────────────────────────────────────────────────────
  const SettingsTab = () => (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>

      {/* ── CORE ── */}
      <SLabel t="CORE" />
      <View style={styles.card}>
        <ToggleRow icon="🎬" label="Reels Feature" sub="Master switch — turns the entire Reels section on or off for all users."
          val={config.reelsEnabled} onCh={v => set('reelsEnabled', v)} color="#F75A9E" />
        <Divider />
        <ToggleRow icon="📺" label="Channel Creation" sub="Users can opt in to create their own creator channel from the Explore tab."
          val={config.channelCreationEnabled} onCh={v => set('channelCreationEnabled', v)} />
        <Divider />
        <ToggleRow icon="✅" label="Auto-Approve User Submissions"
          sub="ON = user-submitted reels go live instantly. OFF = they sit in a queue for your approval."
          val={config.autoApproveUserSubmissions} onCh={v => set('autoApproveUserSubmissions', v)} color="#F7A45A" />
      </View>

      {/* ── FEED ALGORITHM ── */}
      <SLabel t="FEED ALGORITHM" />
      <View style={styles.card}>
        <OptionRow
          label="Feed Order"
          sub="How reels are ranked and served to each user."
          value={config.feedOrder}
          onSelect={v => set('feedOrder', v)}
          options={[
            { val: 'following_first', label: '👥 Following First' },
            { val: 'trending',        label: '🔥 Trending' },
            { val: 'chronological',   label: '🕐 Newest' },
            { val: 'random',          label: '🎲 Random' },
          ]}
        />
        <Divider />
        <StepRow label="Max Rewatches / Session" sub="How many times a user can watch the same reel in one session."
          value={config.maxRewatchesPerSession} unit="×"
          min={1} max={20}
          onInc={() => set('maxRewatchesPerSession', Math.min(20, config.maxRewatchesPerSession + 1))}
          onDec={() => set('maxRewatchesPerSession', Math.max(1,  config.maxRewatchesPerSession - 1))} />
        <Divider />
        <StepRow label="Preload Buffer" sub="How many reels to silently load in the background."
          value={config.preloadCount} unit=" reels"
          min={1} max={10}
          onInc={() => set('preloadCount', Math.min(10, config.preloadCount + 1))}
          onDec={() => set('preloadCount', Math.max(1,  config.preloadCount - 1))} />
        <Divider />
        <StepRow label="Watched Threshold" sub="% of video that must play before it counts as 'seen'."
          value={config.watchedThresholdPct} unit="%"
          min={10} max={100}
          onInc={() => set('watchedThresholdPct', Math.min(100, config.watchedThresholdPct + 10))}
          onDec={() => set('watchedThresholdPct', Math.max(10,  config.watchedThresholdPct - 10))} />
        <Divider />
        <StepRow label="Max Reels Per Session" sub="Cap on how many reels a user sees in one sitting."
          value={config.maxReelsPerSession} unit=" reels"
          min={10} max={200}
          onInc={() => set('maxReelsPerSession', Math.min(200, config.maxReelsPerSession + 10))}
          onDec={() => set('maxReelsPerSession', Math.max(10,  config.maxReelsPerSession - 10))} />
      </View>

      {/* ── ENGAGEMENT ── */}
      <SLabel t="ENGAGEMENT BUTTONS" />
      <View style={styles.card}>
        <ToggleRow icon="❤️"  label="Like Button"      val={config.likesEnabled}      onCh={v => set('likesEnabled', v)} />
        <Divider />
        <ToggleRow icon="💬"  label="Comment Section"  val={config.commentsEnabled}   onCh={v => set('commentsEnabled', v)} />
        <Divider />
        <ToggleRow icon="🔖"  label="Save / Bookmark"  val={config.bookmarkEnabled}   onCh={v => set('bookmarkEnabled', v)} />
        <Divider />
        <ToggleRow icon="➕"  label="Subscribe / Follow Creator" sub="Follow button visible on each reel."
          val={config.subscribeEnabled} onCh={v => set('subscribeEnabled', v)} />
        <Divider />
        <ToggleRow icon="😀"  label="Emoji Reactions"  sub="Floating emoji burst on tap (Phase 2)."
          val={config.emojiReactEnabled} onCh={v => set('emojiReactEnabled', v)} color="#F7A45A" />
        <Divider />
        <ToggleRow icon="🚩"  label="Report Button"    val={config.reportEnabled}     onCh={v => set('reportEnabled', v)} color="#FF6B6B" />
      </View>

      {/* ── SHARING ── */}
      <SLabel t="SHARING" />
      <View style={styles.card}>
        <ToggleRow icon="💌" label="Share to Chat"
          sub="User can send a reel directly to a match or group chat inside the app."
          val={config.shareToChat} onCh={v => set('shareToChat', v)} />
        <Divider />
        <ToggleRow icon="📋" label="Repost to Own Channel"
          sub="User can add any reel to their own creator channel page (like a retweet)."
          val={config.shareToOwnChannel} onCh={v => set('shareToOwnChannel', v)} />
        <Divider />
        <ToggleRow icon="🔗" label="External Share"
          sub="Share link or send to WhatsApp, Instagram, etc. outside the app."
          val={config.externalShare} onCh={v => set('externalShare', v)} />
        <Divider />
        <ToggleRow icon="⬇️" label="Download Allowed"
          sub="Users can download reel to camera roll."
          val={config.downloadEnabled} onCh={v => set('downloadEnabled', v)} color="#FF6B6B" />
        {config.downloadEnabled && (
          <>
            <Divider />
            <ToggleRow icon="🏷️" label="Watermark on Download"
              sub="Brand watermark added to downloaded videos."
              val={config.watermarkOnDownload} onCh={v => set('watermarkOnDownload', v)} color="#F7A45A" />
          </>
        )}
      </View>

      {/* ── COMMENTS CONFIG ── */}
      <SLabel t="COMMENTS CONFIG" />
      <View style={styles.card}>
        <ToggleRow icon="👍" label="Like Comments"     val={config.commentLikesEnabled} onCh={v => set('commentLikesEnabled', v)} />
        <Divider />
        <ToggleRow icon="↩️" label="Replies to Comments" val={config.commentReplies}    onCh={v => set('commentReplies', v)} />
        <Divider />
        <ToggleRow icon="📌" label="Pinned Comments"   val={config.pinnedComments}      onCh={v => set('pinnedComments', v)} />
        <Divider />
        <StepRow label="Max Comment Length" sub="Characters allowed per comment."
          value={config.maxCommentLength} unit=" chars"
          min={50} max={500}
          onInc={() => set('maxCommentLength', Math.min(500, config.maxCommentLength + 50))}
          onDec={() => set('maxCommentLength', Math.max(50,  config.maxCommentLength - 50))} />
        <Divider />
        <OptionRow label="Auto-Moderation" sub="How aggressively to filter comment content."
          value={config.commentModeration} onSelect={v => set('commentModeration', v)}
          options={[
            { val: 'off',    label: 'Off' },
            { val: 'soft',   label: 'Soft' },
            { val: 'strict', label: 'Strict' },
          ]}
          colors={['#FF6B6B', '#F7A45A', '#4FC6A4']}
        />
      </View>

      {/* ── DISCOVERY ── */}
      <SLabel t="DISCOVERY" />
      <View style={styles.card}>
        <ToggleRow icon="🔍" label="Reels Searchable"  sub="Users can search for reels by keyword." val={config.reelsSearchable}  onCh={v => set('reelsSearchable', v)} />
        <Divider />
        <ToggleRow icon="#️⃣" label="Search by Hashtag" val={config.searchByHashtag} onCh={v => set('searchByHashtag', v)} />
        <Divider />
        <ToggleRow icon="🎵" label="Search by Audio"   sub="Find reels using the same sound." val={config.searchByAudio}   onCh={v => set('searchByAudio', v)} color="#F7A45A" />
        <Divider />
        <ToggleRow icon="🔥" label="Trending Section"  sub="Curated trending row at the top of the Reels tab." val={config.trendingSection} onCh={v => set('trendingSection', v)} />
        <Divider />
        <ToggleRow icon="⭐" label="Featured Section"  sub="Hand-picked reels you curate from the Import tab." val={config.featuredSection} onCh={v => set('featuredSection', v)} />
      </View>

      {/* ── MODERATION ── */}
      <SLabel t="MODERATION" />
      <View style={styles.card}>
        <ToggleRow icon="🛡️" label="NSFW Auto-Filter"  val={config.nsfwFilter} onCh={v => set('nsfwFilter', v)} color="#FF6B6B" />
        {config.nsfwFilter && (
          <>
            <Divider />
            <OptionRow label="NSFW Sensitivity" value={config.nsfwSensitivity} onSelect={v => set('nsfwSensitivity', v)}
              options={[
                { val: 'low',    label: 'Low' },
                { val: 'medium', label: 'Medium' },
                { val: 'strict', label: 'Strict' },
              ]}
              colors={['#F7A45A', '#FFD700', '#4FC6A4']}
            />
          </>
        )}
        <Divider />
        <StepRow label="Auto-Hide After Reports"
          sub="Reel hidden from feed once it reaches this many user reports."
          value={config.autoHideAfterReports} unit=" reports"
          min={1} max={50}
          onInc={() => set('autoHideAfterReports', Math.min(50, config.autoHideAfterReports + 1))}
          onDec={() => set('autoHideAfterReports', Math.max(1,  config.autoHideAfterReports - 1))} />
        <Divider />
        <ToggleRow icon="🔞" label="Age Gate" sub="Show adult content warning before entering Reels tab."
          val={config.ageGateEnabled} onCh={v => set('ageGateEnabled', v)} color="#F7A45A" />
      </View>

      {/* Save */}
      <TouchableOpacity
        style={[styles.saveBtn, !hasPendingSettings && styles.saveBtnOff]}
        onPress={() => hasPendingSettings && triggerSave('settings')}
        disabled={!hasPendingSettings || saving}
      >
        {saving && pendingAction === 'settings'
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.saveBtnText}>{hasPendingSettings ? '💾  Save Settings' : 'No Pending Changes'}</Text>
        }
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // TAB: HASHTAGS
  // ─────────────────────────────────────────────────────────────────────────
  const HashtagsTab = () => {
    const [activePlatform, setActivePlatform] = useState('youtube');
    const [newTag,         setNewTag]         = useState('');
    const [newBlackTag,    setNewBlackTag]     = useState('');

    const isBlacklist = activePlatform === 'blacklist';
    const list        = isBlacklist ? hashtags.blacklist : (hashtags[activePlatform] || []);

    const addTag = (tag, bl = false) => {
      const clean = tag.trim().toLowerCase().replace(/^#/, '');
      if (!clean) return;
      const key = bl ? 'blacklist' : activePlatform;
      if (hashtags[key]?.includes(clean)) { Alert.alert('Duplicate', `#${clean} already in the list.`); return; }
      setHashtags(p => ({ ...p, [key]: [...(p[key] || []), clean] }));
      bl ? setNewBlackTag('') : setNewTag('');
    };

    const removeTag = (tag, bl = false) => {
      const key = bl ? 'blacklist' : activePlatform;
      setHashtags(p => ({ ...p, [key]: p[key].filter(t => t !== tag) }));
    };

    return (
      <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>

        {/* Info box */}
        <View style={styles.infoBox}>
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={styles.infoText}>
            When someone posts with these hashtags on the matching platform, your Cloud Function
            picks up the video ID and auto-embeds it in the app — zero storage cost on your end.
            Instagram and TikTok work via user-submitted links; YouTube is fully automatic via the free API quota.
          </Text>
        </View>

        {/* Platform switcher */}
        <View style={styles.platformRow}>
          {[...PLATFORMS, { id: 'blacklist', label: 'Blacklist', icon: '🚫', color: '#FF6B6B' }].map(p => (
            <TouchableOpacity
              key={p.id}
              style={[styles.platformChip, activePlatform === p.id && { backgroundColor: p.color + '22', borderColor: p.color }]}
              onPress={() => { setActivePlatform(p.id); setNewTag(''); }}
            >
              <Text style={styles.platformIcon}>{p.icon}</Text>
              <Text style={[styles.platformLabel, activePlatform === p.id && { color: p.color }]}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Active platform description */}
        {!isBlacklist && (
          <View style={[styles.platformDesc, { borderColor: (PLATFORMS.find(p => p.id === activePlatform)?.color || '#888') + '44' }]}>
            <Text style={styles.platformDescText}>
              {activePlatform === 'youtube'   && '▶️  YouTube: Auto-monitored via Cloud Function. Free within 10k daily API quota. Fully automated.'}
              {activePlatform === 'instagram' && '📸  Instagram: Auto-monitoring blocked by Meta. Users paste their reel link in-app → appears here for your approval.'}
              {activePlatform === 'tiktok'    && '🎵  TikTok: Same as Instagram — user-submitted links go to approval queue.'}
            </Text>
          </View>
        )}
        {isBlacklist && (
          <View style={[styles.platformDesc, { borderColor: '#FF6B6B44' }]}>
            <Text style={styles.platformDescText}>
              🚫  Blacklist: Reels containing these hashtags are never shown, regardless of platform.
            </Text>
          </View>
        )}

        {/* Tag list */}
        <SLabel t={isBlacklist ? 'BLOCKED HASHTAGS' : `MONITORED ON ${activePlatform.toUpperCase()}`} />
        {list.length === 0 ? (
          <View style={styles.emptyTags}>
            <Text style={styles.emptyTagsText}>No hashtags added yet</Text>
          </View>
        ) : (
          <View style={styles.tagCloud}>
            {list.map(tag => (
              <View key={tag} style={[styles.tagChip, isBlacklist && styles.tagChipBan]}>
                <Text style={[styles.tagChipText, isBlacklist && { color: '#FF6B6B' }]}>#{tag}</Text>
                <TouchableOpacity onPress={() => removeTag(tag, isBlacklist)} style={styles.tagRemove}>
                  <Text style={styles.tagRemoveText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Add tag input */}
        <View style={styles.addTagRow}>
          <Text style={styles.hashPrefix}>#</Text>
          <TextInput
            style={styles.tagInput}
            placeholder={isBlacklist ? 'Block a hashtag…' : 'Add a hashtag…'}
            placeholderTextColor="#333"
            value={isBlacklist ? newBlackTag : newTag}
            onChangeText={isBlacklist ? setNewBlackTag : setNewTag}
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={() => addTag(isBlacklist ? newBlackTag : newTag, isBlacklist)}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={styles.addTagBtn}
            onPress={() => addTag(isBlacklist ? newBlackTag : newTag, isBlacklist)}
          >
            <Text style={styles.addTagBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        {/* Save hashtags */}
        <TouchableOpacity
          style={[styles.saveBtn, !hasPendingHashtags && styles.saveBtnOff, { marginTop: 24 }]}
          onPress={() => hasPendingHashtags && triggerSave('hashtags')}
          disabled={!hasPendingHashtags || saving}
        >
          {saving && pendingAction === 'hashtags'
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>{hasPendingHashtags ? '💾  Save Hashtags' : 'No Pending Changes'}</Text>
          }
        </TouchableOpacity>
        <View style={{ height: 40 }} />
      </ScrollView>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  // TAB: IMPORT
  // ─────────────────────────────────────────────────────────────────────────
  const ImportTab = () => {
    const pInfo = importPreview ? PLATFORMS.find(p => p.id === importPreview.platform) : null;

    return (
      <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>

        {/* URL Input */}
        <SLabel t="PASTE REEL URL" />
        <View style={styles.card}>
          <Text style={styles.importHint}>
            Paste any public YouTube, Instagram, or TikTok URL. Works for individual reels and YouTube Shorts.
          </Text>
          <View style={styles.importInputRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="https://www.youtube.com/shorts/…"
              placeholderTextColor="#333"
              value={importUrl}
              onChangeText={setImportUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <TouchableOpacity
              style={[styles.fetchBtn, (!importUrl.trim() || fetching) && styles.fetchBtnOff]}
              onPress={handleFetch}
              disabled={!importUrl.trim() || fetching}
            >
              {fetching
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.fetchBtnText}>Fetch</Text>
              }
            </TouchableOpacity>
          </View>
        </View>

        {/* Preview */}
        {importPreview && (
          <>
            <SLabel t="PREVIEW" />
            <View style={[styles.card, { borderColor: (pInfo?.color || ACCENT) + '55' }]}>
              {/* Platform badge */}
              <View style={styles.previewTopRow}>
                <View style={[styles.platformBadge, { backgroundColor: (pInfo?.color || '#888') + '22', borderColor: (pInfo?.color || '#888') + '55' }]}>
                  <Text style={styles.platformBadgeIcon}>{pInfo?.icon}</Text>
                  <Text style={[styles.platformBadgeText, { color: pInfo?.color || '#888' }]}>{pInfo?.label}</Text>
                </View>
                {importPreview.needsManual && (
                  <View style={styles.manualBadge}>
                    <Text style={styles.manualBadgeText}>⚠️ Fill in manually</Text>
                  </View>
                )}
              </View>

              {/* Thumbnail */}
              {importPreview.thumbnail ? (
                <Image source={{ uri: importPreview.thumbnail }} style={styles.previewThumb} resizeMode="cover" />
              ) : (
                <View style={styles.previewThumbPlaceholder}>
                  <Text style={{ fontSize: 32 }}>{pInfo?.icon || '🎬'}</Text>
                  <Text style={styles.previewThumbPlaceholderText}>No thumbnail available</Text>
                </View>
              )}

              {/* Editable fields */}
              <Text style={styles.fieldLabel}>Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="Reel title…"
                placeholderTextColor="#333"
                value={manualTitle}
                onChangeText={setManualTitle}
              />

              <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Creator / Author</Text>
              <TextInput
                style={[styles.input, { marginBottom: 12 }]}
                placeholder="Creator name…"
                placeholderTextColor="#333"
                value={manualAuthor}
                onChangeText={setManualAuthor}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}
                contentContainerStyle={{ gap: 6 }}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity key={cat}
                    style={[styles.catChip, importCategory === cat && { backgroundColor: ACCENT + '22', borderColor: ACCENT }]}
                    onPress={() => setImportCategory(cat)}>
                    <Text style={[styles.catChipText, importCategory === cat && { color: ACCENT }]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Embed URL preview */}
              <View style={styles.embedUrlBox}>
                <Text style={styles.embedUrlLabel}>Embed URL</Text>
                <Text style={styles.embedUrlText} numberOfLines={2}>{importPreview.embedUrl || 'Could not generate embed URL'}</Text>
              </View>

              {/* Confirm button */}
              <TouchableOpacity
                style={[styles.confirmBtn, (!manualTitle.trim() || !importPreview.embedUrl) && styles.confirmBtnOff]}
                onPress={handleConfirmImport}
                disabled={!manualTitle.trim() || !importPreview.embedUrl}
              >
                <Text style={styles.confirmBtnText}>➕  Add to App</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Recent imports */}
        <SLabel t={`RECENTLY IMPORTED (${imports.length})`} />
        {loadingImports ? (
          <ActivityIndicator color={ACCENT} style={{ marginVertical: 20 }} />
        ) : imports.length === 0 ? (
          <View style={styles.emptyImports}>
            <Text style={styles.emptyImportsText}>No reels imported yet</Text>
          </View>
        ) : (
          imports.map(reel => {
            const pi = PLATFORMS.find(p => p.id === reel.platform);
            return (
              <View key={reel.id} style={[styles.importCard, reel.status === 'hidden' && { opacity: 0.5 }]}>
                <View style={styles.importCardLeft}>
                  {reel.thumbnail
                    ? <Image source={{ uri: reel.thumbnail }} style={styles.importThumb} />
                    : <View style={[styles.importThumb, styles.importThumbFallback]}>
                        <Text style={{ fontSize: 18 }}>{pi?.icon || '🎬'}</Text>
                      </View>
                  }
                  <View style={{ flex: 1 }}>
                    <Text style={styles.importTitle} numberOfLines={2}>{reel.title}</Text>
                    <View style={styles.importMeta}>
                      <Text style={[styles.importPlatform, { color: pi?.color || '#888' }]}>{pi?.icon} {pi?.label}</Text>
                      <Text style={styles.importDot}>·</Text>
                      <Text style={styles.importCat}>{reel.category}</Text>
                      <Text style={styles.importDot}>·</Text>
                      <Text style={[styles.importStatus, { color: reel.status === 'active' ? '#4FC6A4' : '#FF6B6B' }]}>
                        {reel.status === 'active' ? '🟢' : '🔴'} {reel.status}
                      </Text>
                    </View>
                    {reel.author ? <Text style={styles.importAuthor}>by {reel.author}</Text> : null}
                  </View>
                </View>
                <View style={styles.importActions}>
                  <TouchableOpacity style={styles.importToggleBtn} onPress={() => toggleReelStatus(reel)}>
                    <Text style={styles.importToggleBtnText}>
                      {reel.status === 'active' ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.importDeleteBtn} onPress={() => deleteReel(reel)}>
                    <Text style={styles.importDeleteBtnText}>🗑</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={styles.loadingText}>Loading reels config…</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Text style={{ fontSize: 20 }}>🎬</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Reels Config</Text>
          <Text style={styles.headerSub}>Settings · Hashtag monitoring · Manual import</Text>
        </View>
        {(hasPendingSettings || hasPendingHashtags) && (
          <View style={styles.pendingDot}>
            <Text style={styles.pendingDotText}>●</Text>
          </View>
        )}
      </View>

      {/* Tab bar */}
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
            {activeTab === tab.id && <View style={[styles.tabUnderline, { backgroundColor: ACCENT }]} />}
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'settings' && <SettingsTab />}
      {activeTab === 'hashtags' && <HashtagsTab />}
      {activeTab === 'import'   && <ImportTab />}

      <AdminAuthModal
        visible={authVisible}
        onClose={() => { setAuthVisible(false); setPendingAction(null); }}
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
  root:        { flex: 1, backgroundColor: DARK },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#555', marginTop: 12, fontSize: 14 },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 50 : 58,
    paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  headerIcon:  { width: 42, height: 42, borderRadius: 12, backgroundColor: ACCENT + '22', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#FFF' },
  headerSub:   { fontSize: 12, color: '#444', marginTop: 2 },
  pendingDot:  { width: 10, height: 10, borderRadius: 5, backgroundColor: '#F7A45A' },
  pendingDotText: { display: 'none' },

  tabBar: { flexDirection: 'row', backgroundColor: CARD, borderBottomWidth: 1, borderBottomColor: BORDER },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 11, gap: 3, position: 'relative' },
  tabIcon:       { fontSize: 15 },
  tabLabel:      { fontSize: 12, color: '#555', fontWeight: '600' },
  tabLabelActive:{ color: ACCENT },
  tabUnderline:  { position: 'absolute', bottom: 0, left: '20%', right: '20%', height: 2, borderRadius: 1 },

  tabContent: { padding: 16 },
  sLabel:     { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: '#444', marginBottom: 8, marginTop: 4 },
  divider:    { height: 1, backgroundColor: BORDER, marginVertical: 2 },

  card: { backgroundColor: CARD, borderRadius: 14, borderWidth: 1, borderColor: BORDER, padding: 14, marginBottom: 16 },

  // Toggle row
  toggleRow:  { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 },
  toggleLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleIcon: { fontSize: 18, width: 24, textAlign: 'center' },
  toggleLabel:{ fontSize: 14, fontWeight: '600', color: '#DDD', flex: 1 },
  toggleSub:  { fontSize: 11, color: '#555', marginTop: 2, lineHeight: 16 },

  // Option row
  optionRow:   { paddingVertical: 8 },
  optionLabel: { fontSize: 14, fontWeight: '600', color: '#DDD', marginBottom: 4 },
  optionSub:   { fontSize: 11, color: '#555', marginBottom: 10 },
  pillRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill:        { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1.5, borderColor: BORDER, backgroundColor: DARK },
  pillText:    { fontSize: 12, color: '#666', fontWeight: '600' },

  // Stepper
  stepRow:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 },
  stepLabel:  { fontSize: 14, fontWeight: '600', color: '#DDD' },
  stepSub:    { fontSize: 11, color: '#555', marginTop: 2 },
  stepper:    { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn:    { width: 32, height: 32, borderRadius: 10, backgroundColor: '#1A1A2A', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: BORDER },
  stepBtnText:{ color: ACCENT, fontSize: 18, fontWeight: '700', lineHeight: 20 },
  stepValue:  { fontSize: 15, fontWeight: '700', color: '#EEE', minWidth: 52, textAlign: 'center' },

  // Info box
  infoBox: {
    flexDirection: 'row', gap: 10, alignItems: 'flex-start',
    backgroundColor: '#4FC6A411', borderRadius: 12,
    borderWidth: 1, borderColor: '#4FC6A433', padding: 14, marginBottom: 16,
  },
  infoIcon: { fontSize: 16, marginTop: 1 },
  infoText: { flex: 1, fontSize: 12, color: '#4FC6A4', lineHeight: 18 },

  // Platform switcher
  platformRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  platformChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1, borderColor: BORDER, backgroundColor: CARD,
  },
  platformIcon:  { fontSize: 14 },
  platformLabel: { fontSize: 12, color: '#666', fontWeight: '600' },
  platformDesc: {
    backgroundColor: '#111120', borderRadius: 10,
    borderWidth: 1, padding: 12, marginBottom: 14,
  },
  platformDescText: { fontSize: 12, color: '#666', lineHeight: 18 },

  // Tags
  emptyTags:    { padding: 16, alignItems: 'center' },
  emptyTagsText:{ color: '#333', fontSize: 13 },
  tagCloud:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  tagChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: ACCENT + '15', borderWidth: 1, borderColor: ACCENT + '44',
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
  },
  tagChipBan:    { backgroundColor: '#FF6B6B15', borderColor: '#FF6B6B44' },
  tagChipText:   { fontSize: 12, color: ACCENT, fontWeight: '600' },
  tagRemove:     { padding: 2 },
  tagRemoveText: { color: '#888', fontSize: 12 },
  addTagRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER, paddingHorizontal: 12, paddingVertical: 6,
  },
  hashPrefix: { color: '#555', fontSize: 18, fontWeight: '700' },
  tagInput:   { flex: 1, color: '#EEE', fontSize: 14, paddingVertical: 6 },
  addTagBtn:  { backgroundColor: ACCENT + '22', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: ACCENT + '55' },
  addTagBtnText: { color: ACCENT, fontSize: 13, fontWeight: '700' },

  // Import tab
  importHint: { fontSize: 12, color: '#555', lineHeight: 18, marginBottom: 12 },
  importInputRow: { flexDirection: 'row', gap: 8 },
  input: {
    backgroundColor: DARK, borderRadius: 10,
    borderWidth: 1, borderColor: BORDER,
    paddingHorizontal: 14, paddingVertical: 11,
    color: '#EEE', fontSize: 13,
  },
  fetchBtn: {
    backgroundColor: ACCENT, borderRadius: 10,
    paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', minWidth: 64,
  },
  fetchBtnOff:  { backgroundColor: '#1A1A2A' },
  fetchBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  // Preview
  previewTopRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  platformBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  platformBadgeIcon:{ fontSize: 13 },
  platformBadgeText:{ fontSize: 12, fontWeight: '700' },
  manualBadge:     { backgroundColor: '#F7A45A22', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: '#F7A45A44' },
  manualBadgeText: { color: '#F7A45A', fontSize: 11, fontWeight: '600' },
  previewThumb:    { width: '100%', height: 180, borderRadius: 10, marginBottom: 14, backgroundColor: '#1A1A2A' },
  previewThumbPlaceholder: { width: '100%', height: 140, borderRadius: 10, backgroundColor: '#1A1A2A', justifyContent: 'center', alignItems: 'center', marginBottom: 14, gap: 6 },
  previewThumbPlaceholderText: { color: '#444', fontSize: 12 },
  fieldLabel:      { fontSize: 11, color: '#555', fontWeight: '700', letterSpacing: 0.8, marginBottom: 6 },
  catChip: {
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1, borderColor: BORDER, backgroundColor: DARK,
  },
  catChipText: { fontSize: 12, color: '#666', fontWeight: '600' },
  embedUrlBox: {
    backgroundColor: DARK, borderRadius: 8, padding: 10,
    borderWidth: 1, borderColor: BORDER, marginBottom: 14,
  },
  embedUrlLabel: { fontSize: 10, color: '#444', marginBottom: 4, fontWeight: '700', letterSpacing: 0.8 },
  embedUrlText:  { fontSize: 11, color: '#555', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  confirmBtn:    { backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  confirmBtnOff: { backgroundColor: '#1A1A2A' },
  confirmBtnText:{ color: '#fff', fontSize: 14, fontWeight: '700' },

  // Import list
  emptyImports:    { padding: 20, alignItems: 'center' },
  emptyImportsText:{ color: '#333', fontSize: 13 },
  importCard: {
    backgroundColor: CARD, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER,
    padding: 12, marginBottom: 8,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  importCardLeft: { flex: 1, flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  importThumb:    { width: 60, height: 60, borderRadius: 8, backgroundColor: '#1A1A2A' },
  importThumbFallback: { justifyContent: 'center', alignItems: 'center' },
  importTitle:    { fontSize: 13, fontWeight: '600', color: '#DDD', marginBottom: 4, lineHeight: 18 },
  importMeta:     { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  importPlatform: { fontSize: 11, fontWeight: '600' },
  importDot:      { color: '#333', fontSize: 10 },
  importCat:      { fontSize: 11, color: '#555' },
  importStatus:   { fontSize: 11, fontWeight: '700' },
  importAuthor:   { fontSize: 11, color: '#444', marginTop: 3 },
  importActions:  { gap: 6, alignItems: 'flex-end' },
  importToggleBtn:{ backgroundColor: '#1A1A2A', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: BORDER },
  importToggleBtnText: { color: '#888', fontSize: 12, fontWeight: '600' },
  importDeleteBtn:{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#FF6B6B11', borderWidth: 1, borderColor: '#FF6B6B33', justifyContent: 'center', alignItems: 'center' },
  importDeleteBtnText: { fontSize: 14 },

  // Save button
  saveBtn:    { backgroundColor: ACCENT, borderRadius: 13, paddingVertical: 15, alignItems: 'center' },
  saveBtnOff: { backgroundColor: '#1A1A2A' },
  saveBtnText:{ color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
});
