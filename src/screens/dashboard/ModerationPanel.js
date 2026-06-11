// src/screens/dashboard/ModerationPanel.js
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
} from "react-native";
import { db } from "../../config/firebase";
import {
  collection, getDocs, getDoc, doc, updateDoc, setDoc,
  serverTimestamp, query, orderBy, limit, where
} from 'firebase/firestore';

const TABS = ["Reports", "Banned Users", "Settings"];

const DEFAULT_SETTINGS = {
  autoFlagDuplicateImages: true,
  autoFlagSpamMessages: true,
  maxReportsBeforeReview: 3,
  maxReportsBeforeBan: 10,
  screenshotNotifyEnabled: true,
  copyPasteRestrictionEnabled: true,
};

export default function ModerationPanel() {
  const [activeTab, setActiveTab] = useState("Reports");
  const [reports, setReports] = useState([]);
  const [bannedUsers, setBannedUsers] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  
  // New state for manual ban feature
  const [manualBanUsername, setManualBanUsername] = useState("");
  const [banningManual, setBanningManual] = useState(false);

  useEffect(() => {
    if (activeTab === "Reports") loadReports();
    if (activeTab === "Banned Users") loadBannedUsers();
    if (activeTab === 'Settings') loadSettings();
  }, [activeTab]);

  const loadSettings = async () => {
    try {
      const snap = await getDoc(doc(db, 'config', 'moderationSettings'));
      if (snap.exists()) {
        setSettings({ ...DEFAULT_SETTINGS, ...snap.data().values });
      }
    } catch (e) {}
  };
  
  const loadReports = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, "reports"),
        orderBy("createdAt", "desc"),
        limit(50)
      );
      const snap = await getDocs(q);
      setReports(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) {
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const loadBannedUsers = async () => {
    setLoading(true);
    try {
      // Note: In production, we should query where("isBanned", "==", true)
      const q = query(collection(db, "users"), limit(50));
      const snap = await getDocs(q);
      const banned = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((u) => u.isBanned);
      setBannedUsers(banned);
    } catch (e) {
      setBannedUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const resolveReport = async (reportId) => {
    try {
      await updateDoc(doc(db, "reports", reportId), {
        status: "resolved",
        resolvedAt: serverTimestamp(),
        resolvedBy: "admin", // TODO: Update to active admin user context later
      });
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: "resolved" } : r))
      );
      Alert.alert("✅ Resolved", "Report marked as resolved.");
    } catch (e) {
      Alert.alert("Error", "Could not resolve report.");
    }
  };

  const banUser = async (userId) => {
    Alert.alert("Ban User", "Are you sure you want to ban this user?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Ban",
        style: "destructive",
        onPress: async () => {
          try {
            await updateDoc(doc(db, "users", userId), {
              isBanned: true,
              bannedAt: serverTimestamp(),
              bannedBy: "admin",
            });
            Alert.alert("✅ Banned", "User has been banned.");
            loadBannedUsers();
          } catch (e) {
            Alert.alert("Error", "Could not ban user.");
          }
        },
      },
    ]);
  };

  const manualBanByUsername = async () => {
    const trimmed = manualBanUsername.trim().replace('@', ''); // handle if admin types @
    if (!trimmed) return Alert.alert("Required", "Please enter a username to ban.");
    
    setBanningManual(true);
    try {
      const q = query(collection(db, "users"), where("username", "==", trimmed));
      const snap = await getDocs(q);
      
      if (snap.empty) {
        Alert.alert("Not Found", `No user found with the username @${trimmed}`);
        setBanningManual(false);
        return;
      }

      const userDoc = snap.docs[0];
      
      if (userDoc.data().isBanned) {
        Alert.alert("Info", "This user is already banned.");
        setBanningManual(false);
        setManualBanUsername("");
        return;
      }

      await updateDoc(doc(db, "users", userDoc.id), {
        isBanned: true,
        bannedAt: serverTimestamp(),
        bannedBy: "admin",
      });
      
      Alert.alert("✅ Banned", `User @${trimmed} has been successfully banned.`);
      setManualBanUsername("");
      loadBannedUsers();
    } catch (e) {
      Alert.alert("Error", "Could not complete the manual ban: " + e.message);
    } finally {
      setBanningManual(false);
    }
  };

  const unbanUser = async (userId) => {
    try {
      await updateDoc(doc(db, "users", userId), {
        isBanned: false,
        unbannedAt: serverTimestamp(),
      });
      Alert.alert("✅ Unbanned", "User has been unbanned.");
      loadBannedUsers();
    } catch (e) {
      Alert.alert("Error", "Could not unban user.");
    }
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'config', 'moderationSettings'), {
        values: settings,
        updatedAt: serverTimestamp(),
        updatedBy: 'admin',
      });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
      Alert.alert('✅ Saved', 'Moderation settings saved to Firebase.');
    } catch (e) {
      Alert.alert('Error', 'Could not save: ' + e.message);
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Reports Tab */}
      {activeTab === "Reports" && (
        <View style={styles.tabContent}>
          {loading ? (
            <ActivityIndicator size="large" color="#E94560" style={{ marginTop: 40 }} />
          ) : reports.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🛡️</Text>
              <Text style={styles.emptyTitle}>No Reports Yet</Text>
              <Text style={styles.emptyDesc}>Reports from users will appear here</Text>
            </View>
          ) : (
            <FlatList
              data={reports}
              keyExtractor={(i) => i.id}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <View style={[styles.reportCard, item.status === "resolved" && styles.reportCardResolved]}>
                  <View style={styles.reportHeader}>
                    <Text style={styles.reportType}>{item.type || "General Report"}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: item.status === "resolved" ? "#06D6A040" : "#E9456040" }]}>
                      <Text style={[styles.statusText, { color: item.status === "resolved" ? "#06D6A0" : "#E94560" }]}>
                        {item.status || "pending"}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.reportDesc}>{item.reason || "No reason provided"}</Text>
                  <Text style={styles.reportMeta}>
                    Reported by: {item.reportedBy || "Unknown"} → {item.reportedUser || "Unknown"}
                  </Text>
                  {item.status !== "resolved" && (
                    <View style={styles.reportActions}>
                      <TouchableOpacity style={styles.resolveBtn} onPress={() => resolveReport(item.id)}>
                        <Text style={styles.resolveBtnText}>✅ Resolve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.banBtn} onPress={() => banUser(item.reportedUser)}>
                        <Text style={styles.banBtnText}>🚫 Ban User</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            />
          )}
        </View>
      )}

      {/* Banned Users Tab */}
      {activeTab === "Banned Users" && (
        <View style={styles.tabContent}>
          
          {/* New: Manual Ban Section */}
          <View style={styles.manualBanContainer}>
             <Text style={styles.manualBanTitle}>Proactive Ban</Text>
             <View style={styles.manualBanRow}>
                <TextInput 
                  style={styles.manualBanInput}
                  placeholder="@username"
                  placeholderTextColor="#AAA"
                  value={manualBanUsername}
                  onChangeText={setManualBanUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity 
                  style={styles.manualBanBtn} 
                  onPress={manualBanByUsername}
                  disabled={banningManual}
                >
                  {banningManual ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.manualBanBtnText}>Ban User</Text>}
                </TouchableOpacity>
             </View>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#E94560" style={{ marginTop: 40 }} />
          ) : bannedUsers.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>✅</Text>
              <Text style={styles.emptyTitle}>No Banned Users</Text>
              <Text style={styles.emptyDesc}>Banned users will appear here</Text>
            </View>
          ) : (
            <FlatList
              data={bannedUsers}
              keyExtractor={(i) => i.id}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <View style={styles.bannedCard}>
                  <View style={styles.bannedAvatar}>
                    <Text style={styles.bannedAvatarText}>
                      {(item.displayName || item.username || "U")[0].toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.bannedInfo}>
                    <Text style={styles.bannedName}>
                      {item.displayName || "Unknown"} {item.username ? `(@${item.username})` : ''}
                    </Text>
                    <Text style={styles.bannedMeta}>ID: {item.id.slice(0, 12)}...</Text>
                  </View>
                  <TouchableOpacity style={styles.unbanBtn} onPress={() => unbanUser(item.id)}>
                    <Text style={styles.unbanBtnText}>Unban</Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          )}
        </View>
      )}

      {/* Settings Tab */}
      {activeTab === "Settings" && (
        <ScrollView style={styles.tabContent} contentContainerStyle={{ padding: 16 }}>
          <View style={styles.settingsCard}>
            <Text style={styles.settingsTitle}>🛡️ Auto-Moderation Settings</Text>
            {[
              { key: "autoFlagDuplicateImages", label: "Auto-Flag Duplicate Images", desc: "Flag when same photo uploaded to 2 accounts" },
              { key: "autoFlagSpamMessages", label: "Auto-Flag Spam Messages", desc: "Detect and flag mass messaging behavior" },
              { key: "screenshotNotifyEnabled", label: "Screenshot Notifications", desc: "Notify users when screenshot taken" },
              { key: "copyPasteRestrictionEnabled", label: "Copy-Paste Restriction", desc: "Block paste in chat input fields" },
            ].map((setting, i) => (
              <View key={i} style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>{setting.label}</Text>
                  <Text style={styles.settingDesc}>{setting.desc}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.settingToggle, { backgroundColor: settings[setting.key] ? "#E9456020" : "#F0F0F5" }]}
                  onPress={() => setSettings((prev) => ({ ...prev, [setting.key]: !prev[setting.key] }))}
                >
                  <Text style={{ color: settings[setting.key] ? "#E94560" : "#AAA", fontSize: 18 }}>
                    {settings[setting.key] ? "●" : "○"}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          <View style={styles.settingsCard}>
            <Text style={styles.settingsTitle}>⚡ Report Thresholds</Text>
            {[
              { key: "maxReportsBeforeReview", label: "Reports Before Review", desc: "Auto-flag for review after X reports" },
              { key: "maxReportsBeforeBan", label: "Reports Before Auto-Ban", desc: "Auto-ban after X reports" },
            ].map((setting, i) => (
              <View key={i} style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>{setting.label}</Text>
                  <Text style={styles.settingDesc}>{setting.desc}</Text>
                </View>
                <TextInput
                  style={styles.numberInput}
                  value={String(settings[setting.key])}
                  onChangeText={(val) => setSettings((prev) => ({ ...prev, [setting.key]: val }))}
                  keyboardType="numeric"
                />
              </View>
            ))}
          </View>
          <View style={{ height: 40 }} />
          <TouchableOpacity style={styles.saveBtn} onPress={saveSettings} disabled={savingSettings}>
            {savingSettings
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.saveBtnText}>{settingsSaved ? '✅ Saved' : '💾 Save Moderation Settings'}</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  saveBtn: {
    backgroundColor: '#E94560',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  wrapper: { flex: 1, backgroundColor: "#F0F0F5" },
  tabs: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#E94560",
  },
  tabText: { fontSize: 13, color: "#AAA", fontWeight: "600" },
  tabTextActive: { color: "#E94560" },
  tabContent: { flex: 1 },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 80,
  },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: "#1A1A2E", marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: "#AAA" },
  
  // New Styles for Manual Ban
  manualBanContainer: {
    backgroundColor: '#FFF',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  manualBanTitle: { fontSize: 14, fontWeight: "700", color: "#1A1A2E", marginBottom: 10 },
  manualBanRow: { flexDirection: 'row', gap: 10 },
  manualBanInput: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1A1A2E',
  },
  manualBanBtn: {
    backgroundColor: '#E94560',
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  manualBanBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },

  reportCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  reportCardResolved: { opacity: 0.6 },
  reportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  reportType: { fontSize: 14, fontWeight: "700", color: "#1A1A2E" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: "700" },
  reportDesc: { fontSize: 13, color: "#555", marginBottom: 6 },
  reportMeta: { fontSize: 11, color: "#AAA", marginBottom: 10 },
  reportActions: { flexDirection: "row", gap: 8 },
  resolveBtn: {
    flex: 1,
    backgroundColor: "#06D6A020",
    borderRadius: 8,
    padding: 8,
    alignItems: "center",
  },
  resolveBtnText: { color: "#06D6A0", fontSize: 13, fontWeight: "600" },
  banBtn: {
    flex: 1,
    backgroundColor: "#E9456020",
    borderRadius: 8,
    padding: 8,
    alignItems: "center",
  },
  banBtnText: { color: "#E94560", fontSize: 13, fontWeight: "600" },
  bannedCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  bannedAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E9456020",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  bannedAvatarText: { color: "#E94560", fontWeight: "700", fontSize: 16 },
  bannedInfo: { flex: 1 },
  bannedName: { fontSize: 14, fontWeight: "600", color: "#1A1A2E" },
  bannedMeta: { fontSize: 11, color: "#AAA", marginTop: 2 },
  unbanBtn: {
    backgroundColor: "#06D6A020",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  unbanBtnText: { color: "#06D6A0", fontSize: 12, fontWeight: "700" },
  settingsCard: {
    backgroundColor: "#FFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  settingsTitle: { fontSize: 14, fontWeight: "700", color: "#1A1A2E", marginBottom: 12 },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  settingInfo: { flex: 1, paddingRight: 12 },
  settingLabel: { fontSize: 13, fontWeight: "600", color: "#1A1A2E" },
  settingDesc: { fontSize: 11, color: "#AAA", marginTop: 2 },
  settingToggle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  numberInput: {
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    color: "#1A1A2E",
    width: 60,
    textAlign: "center",
    fontWeight: "600",
  },
});