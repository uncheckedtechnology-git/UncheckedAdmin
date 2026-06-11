//admin role manager screen

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
} from 'firebase/firestore';
import { db } from '../../config/firebase';

// ─── Constants ────────────────────────────────────────────────────────────────
const FALLBACK_MASTER_PASSWORD = 'master2024';
const ROLES_DOC   = doc(db, 'config', 'adminRoles');
const MASTER_DOC  = doc(db, 'config', 'adminMaster');
const CHANGELOG_DOC = doc(db, 'config', 'changeLog');

// ─── Helpers ──────────────────────────────────────────────────────────────────
const generateId = () => `role_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

const logChange = async (action, detail, performedBy) => {
  try {
    await setDoc(CHANGELOG_DOC, {
      entries: arrayUnion({
        action,
        detail,
        performedBy,
        timestamp: new Date().toISOString(),
      }),
    }, { merge: true });
  } catch { /* non-blocking */ }
};

// ─── Sub-components ───────────────────────────────────────────────────────────
const SectionHeader = ({ title, subtitle }) => (
  <View style={s.sectionHeader}>
    <Text style={s.sectionTitle}>{title}</Text>
    {subtitle ? <Text style={s.sectionSubtitle}>{subtitle}</Text> : null}
  </View>
);

// Role card shown in the list
const RoleCard = ({ role, isAdmin, onEdit, onDelete, onChangePassword }) => (
  <View style={s.roleCard}>
    <View style={s.roleCardLeft}>
      <View style={s.roleAvatar}>
        <Text style={s.roleAvatarText}>{(role.label || '?')[0].toUpperCase()}</Text>
      </View>
      <View>
        <Text style={s.roleCardName}>{role.label}</Text>
        {role.designation ? (
          <Text style={s.roleCardDesignation}>{role.designation}</Text>
        ) : null}
        <Text style={s.roleCardId}>ID: {role.id}</Text>
      </View>
    </View>
    <View style={s.roleCardActions}>
      <TouchableOpacity style={s.iconBtn} onPress={() => onChangePassword(role)}>
        <Text style={s.iconBtnText}>🔑</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.iconBtn} onPress={() => onEdit(role)}>
        <Text style={s.iconBtnText}>✏️</Text>
      </TouchableOpacity>
      {!isAdmin && (
        <TouchableOpacity style={[s.iconBtn, s.iconBtnDanger]} onPress={() => onDelete(role)}>
          <Text style={s.iconBtnText}>🗑️</Text>
        </TouchableOpacity>
      )}
    </View>
  </View>
);

// ─── Change Log ───────────────────────────────────────────────────────────────
const ChangeLogPanel = ({ entries }) => (
  <View>
    {entries.length === 0 ? (
      <Text style={s.emptyText}>No changes logged yet.</Text>
    ) : (
      [...entries].reverse().map((e, i) => (
        <View key={i} style={s.logEntry}>
          <Text style={s.logAction}>{e.action}</Text>
          <Text style={s.logDetail}>{e.detail}</Text>
          <Text style={s.logMeta}>
            By {e.performedBy} · {new Date(e.timestamp).toLocaleString()}
          </Text>
        </View>
      ))
    )}
  </View>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function AdminRoleManager() {
  // Gate state
  const [unlocked, setUnlocked]         = useState(false);
  const [masterInput, setMasterInput]   = useState('');
  const [masterError, setMasterError]   = useState('');
  const [masterPassword, setMasterPassword] = useState(FALLBACK_MASTER_PASSWORD);

  // Data state
  const [roles, setRoles]               = useState([]);
  const [changelog, setChangelog]       = useState([]);
  const [loading, setLoading]           = useState(false);
  const [saving, setSaving]             = useState(false);
  const [activeTab, setActiveTab]       = useState('roles'); // roles | log

  // Add / Edit modal
  const [formVisible, setFormVisible]   = useState(false);
  const [editingRole, setEditingRole]   = useState(null); // null = add new
  const [formLabel, setFormLabel]       = useState('');
  const [formDesignation, setFormDesig] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formError, setFormError]       = useState('');

  // Change-password modal
  const [cpVisible, setCpVisible]       = useState(false);
  const [cpRole, setCpRole]             = useState(null);
  const [cpNew, setCpNew]               = useState('');
  const [cpConfirm, setCpConfirm]       = useState('');
  const [cpError, setCpError]           = useState('');

  // Change master password modal
  const [mpVisible, setMpVisible]       = useState(false);
  const [mpCurrent, setMpCurrent]       = useState('');
  const [mpNew, setMpNew]               = useState('');
  const [mpConfirm, setMpConfirm]       = useState('');
  const [mpError, setMpError]           = useState('');

  // ── Unlock screen ──────────────────────────────────────────────────────────
  const handleUnlock = async () => {
    setMasterError('');
    setLoading(true);
    try {
      const snap = await getDoc(MASTER_DOC);
      const storedPw = snap.exists() ? snap.data().password : FALLBACK_MASTER_PASSWORD;
      setMasterPassword(storedPw);
      if (masterInput !== storedPw) {
        setMasterError('Incorrect master password.');
        setLoading(false);
        return;
      }
      await loadData();
      setUnlocked(true);
    } catch (e) {
      setMasterError('Error: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    const [rolesSnap, logSnap] = await Promise.all([
      getDoc(ROLES_DOC),
      getDoc(CHANGELOG_DOC),
    ]);
    setRoles(rolesSnap.exists() ? (rolesSnap.data().roles || []) : []);
    setChangelog(logSnap.exists() ? (logSnap.data().entries || []) : []);
  };

  // ── Save roles to Firebase ──────────────────────────────────────────────────
  const saveRoles = useCallback(async (updatedRoles, logAction, logDetail) => {
    setSaving(true);
    try {
      await setDoc(ROLES_DOC, { roles: updatedRoles });
      await logChange(logAction, logDetail, 'Admin (Master)');
      setRoles(updatedRoles);
      // Refresh log
      const logSnap = await getDoc(CHANGELOG_DOC);
      setChangelog(logSnap.exists() ? (logSnap.data().entries || []) : []);
    } catch (e) {
      Alert.alert('Save Error', e.message);
    } finally {
      setSaving(false);
    }
  }, []);

  // ── Add / Edit form ─────────────────────────────────────────────────────────
  const openAddForm = () => {
    setEditingRole(null);
    setFormLabel('');
    setFormDesig('');
    setFormPassword('');
    setFormError('');
    setFormVisible(true);
  };

  const openEditForm = (role) => {
    setEditingRole(role);
    setFormLabel(role.label);
    setFormDesig(role.designation || '');
    setFormPassword('');
    setFormError('');
    setFormVisible(true);
  };

  const handleFormSave = async () => {
    if (!formLabel.trim()) { setFormError('Name is required.'); return; }
    if (!editingRole && !formPassword.trim()) {
      setFormError('Password is required for new roles.');
      return;
    }

    if (editingRole) {
      // Edit existing
      const updated = roles.map(r =>
        r.id === editingRole.id
          ? { ...r, label: formLabel.trim(), designation: formDesignation.trim() }
          : r
      );
      await saveRoles(updated, 'EDIT_ROLE', `Edited role "${formLabel.trim()}"`);
    } else {
      // Add new
      const newRole = {
        id: generateId(),
        label: formLabel.trim(),
        designation: formDesignation.trim(),
        password: formPassword.trim(),
      };
      await saveRoles([...roles, newRole], 'ADD_ROLE', `Added role "${newRole.label}"`);
    }
    setFormVisible(false);
  };

  // ── Delete role ─────────────────────────────────────────────────────────────
  const handleDelete = (role) => {
    Alert.alert(
      'Remove Role',
      `Remove "${role.label}"? They will no longer be able to save changes.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const updated = roles.filter(r => r.id !== role.id);
            await saveRoles(updated, 'DELETE_ROLE', `Removed role "${role.label}"`);
          },
        },
      ]
    );
  };

  // ── Change password modal ───────────────────────────────────────────────────
  const openChangePw = (role) => {
    setCpRole(role);
    setCpNew('');
    setCpConfirm('');
    setCpError('');
    setCpVisible(true);
  };

  const handleChangePw = async () => {
    if (!cpNew.trim())            { setCpError('Enter a new password.'); return; }
    if (cpNew !== cpConfirm)      { setCpError('Passwords do not match.'); return; }
    if (cpNew.length < 6)         { setCpError('Password must be at least 6 characters.'); return; }

    const updated = roles.map(r =>
      r.id === cpRole.id ? { ...r, password: cpNew.trim() } : r
    );
    await saveRoles(updated, 'CHANGE_PASSWORD', `Changed password for "${cpRole.label}"`);
    setCpVisible(false);
  };

  // ── Change master password ──────────────────────────────────────────────────
  const handleChangeMasterPw = async () => {
    if (mpCurrent !== masterPassword) { setMpError('Current password is incorrect.'); return; }
    if (!mpNew.trim())                { setMpError('Enter a new password.'); return; }
    if (mpNew !== mpConfirm)          { setMpError('Passwords do not match.'); return; }
    if (mpNew.length < 6)             { setMpError('Password must be at least 6 characters.'); return; }

    setSaving(true);
    try {
      await setDoc(MASTER_DOC, { password: mpNew.trim() });
      await logChange('CHANGE_MASTER_PASSWORD', 'Master password updated', 'Admin (Master)');
      setMasterPassword(mpNew.trim());
      setMpVisible(false);
      Alert.alert('Done', 'Master password updated.');
    } catch (e) {
      setMpError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // LOCK SCREEN
  // ─────────────────────────────────────────────────────────────────────────────
  if (!unlocked) {
    return (
      <KeyboardAvoidingView
        style={s.lockContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.lockBox}>
          <Text style={s.lockIcon}>🔐</Text>
          <Text style={s.lockTitle}>Admin Role Manager</Text>
          <Text style={s.lockSubtitle}>
            This screen is protected. Enter the master password to continue.
          </Text>
          <TextInput
            style={s.lockInput}
            placeholder="Master password"
            placeholderTextColor="#aaa"
            secureTextEntry
            value={masterInput}
            onChangeText={t => { setMasterInput(t); setMasterError(''); }}
            onSubmitEditing={handleUnlock}
          />
          {masterError ? <Text style={s.errorText}>{masterError}</Text> : null}
          <TouchableOpacity style={s.unlockBtn} onPress={handleUnlock} disabled={loading}>
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.unlockBtnText}>Unlock</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // MAIN CONTENT
  // ─────────────────────────────────────────────────────────────────────────────
  const adminRole  = roles.find(r => r.id === 'admin' || r.label.toLowerCase() === 'admin');
  const otherRoles = roles.filter(r => r !== adminRole);

  return (
    <View style={s.container}>
      {/* Tab bar */}
      <View style={s.tabBar}>
        {['roles', 'log'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[s.tab, activeTab === tab && s.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>
              {tab === 'roles' ? `Roles (${roles.length})` : 'Change Log'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        {activeTab === 'roles' && (
          <>
            {/* Admin role (protected — can only change password) */}
            {adminRole && (
              <>
                <SectionHeader title="Admin" subtitle="Can only change password, not remove." />
                <RoleCard
                  role={adminRole}
                  isAdmin
                  onEdit={openEditForm}
                  onDelete={handleDelete}
                  onChangePassword={openChangePw}
                />
              </>
            )}

            {/* Interns / Employees */}
            <SectionHeader
              title="Interns & Employees"
              subtitle="These roles appear in every save modal across the app."
            />
            {otherRoles.length === 0 && (
              <Text style={s.emptyText}>No roles added yet. Tap + Add Role below.</Text>
            )}
            {otherRoles.map(role => (
              <RoleCard
                key={role.id}
                role={role}
                isAdmin={false}
                onEdit={openEditForm}
                onDelete={handleDelete}
                onChangePassword={openChangePw}
              />
            ))}

            <TouchableOpacity style={s.addRoleBtn} onPress={openAddForm}>
              <Text style={s.addRoleBtnText}>+ Add Role</Text>
            </TouchableOpacity>

            {/* Master password section */}
            <SectionHeader
              title="Master Password"
              subtitle="Used to unlock this screen. Not visible to interns."
            />
            <TouchableOpacity
              style={s.changeMasterBtn}
              onPress={() => { setMpCurrent(''); setMpNew(''); setMpConfirm(''); setMpError(''); setMpVisible(true); }}
            >
              <Text style={s.changeMasterBtnText}>🔐 Change Master Password</Text>
            </TouchableOpacity>
          </>
        )}

        {activeTab === 'log' && (
          <>
            <SectionHeader
              title="Change Log"
              subtitle="Every role action is recorded here."
            />
            <ChangeLogPanel entries={changelog} />
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {saving && (
        <View style={s.savingOverlay}>
          <ActivityIndicator color="#E91E8C" size="large" />
          <Text style={s.savingText}>Saving…</Text>
        </View>
      )}

      {/* ── Add / Edit Role Modal ── */}
      <Modal visible={formVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>
              {editingRole ? 'Edit Role' : 'Add New Role'}
            </Text>

            <Text style={s.inputLabel}>Display Name *</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. Intern 1, Content Team"
              placeholderTextColor="#aaa"
              value={formLabel}
              onChangeText={t => { setFormLabel(t); setFormError(''); }}
            />

            <Text style={s.inputLabel}>Designation (optional)</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. Content Moderator, Growth Intern"
              placeholderTextColor="#aaa"
              value={formDesignation}
              onChangeText={setFormDesig}
            />

            {!editingRole && (
              <>
                <Text style={s.inputLabel}>Password *</Text>
                <TextInput
                  style={s.input}
                  placeholder="Min 6 characters"
                  placeholderTextColor="#aaa"
                  secureTextEntry
                  value={formPassword}
                  onChangeText={t => { setFormPassword(t); setFormError(''); }}
                />
              </>
            )}

            {formError ? <Text style={s.errorText}>{formError}</Text> : null}

            <View style={s.modalActions}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setFormVisible(false)}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.confirmBtn} onPress={handleFormSave}>
                <Text style={s.confirmText}>{editingRole ? 'Save Changes' : 'Add Role'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Change Password Modal ── */}
      <Modal visible={cpVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>
              Change Password{cpRole ? ` — ${cpRole.label}` : ''}
            </Text>

            <Text style={s.inputLabel}>New Password</Text>
            <TextInput
              style={s.input}
              placeholder="Min 6 characters"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={cpNew}
              onChangeText={t => { setCpNew(t); setCpError(''); }}
            />

            <Text style={s.inputLabel}>Confirm New Password</Text>
            <TextInput
              style={s.input}
              placeholder="Repeat password"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={cpConfirm}
              onChangeText={t => { setCpConfirm(t); setCpError(''); }}
            />

            {cpError ? <Text style={s.errorText}>{cpError}</Text> : null}

            <View style={s.modalActions}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setCpVisible(false)}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.confirmBtn} onPress={handleChangePw}>
                <Text style={s.confirmText}>Update Password</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Change Master Password Modal ── */}
      <Modal visible={mpVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>Change Master Password</Text>
            <Text style={s.modalSubtitle}>
              This protects the Role Manager screen itself.
            </Text>

            <Text style={s.inputLabel}>Current Master Password</Text>
            <TextInput
              style={s.input}
              placeholder="Current password"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={mpCurrent}
              onChangeText={t => { setMpCurrent(t); setMpError(''); }}
            />

            <Text style={s.inputLabel}>New Master Password</Text>
            <TextInput
              style={s.input}
              placeholder="Min 6 characters"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={mpNew}
              onChangeText={t => { setMpNew(t); setMpError(''); }}
            />

            <Text style={s.inputLabel}>Confirm New Password</Text>
            <TextInput
              style={s.input}
              placeholder="Repeat new password"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={mpConfirm}
              onChangeText={t => { setMpConfirm(t); setMpError(''); }}
            />

            {mpError ? <Text style={s.errorText}>{mpError}</Text> : null}

            <View style={s.modalActions}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setMpVisible(false)}>
                <Text style={s.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.confirmBtn} onPress={handleChangeMasterPw}>
                <Text style={s.confirmText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  // Lock screen
  lockContainer: {
    flex: 1,
    backgroundColor: '#F7F8FA',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  lockBox: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  lockIcon:     { fontSize: 40, marginBottom: 12 },
  lockTitle:    { fontSize: 20, fontWeight: '700', color: '#1A1A2E', marginBottom: 6 },
  lockSubtitle: { fontSize: 13, color: '#888', textAlign: 'center', marginBottom: 20, lineHeight: 19 },
  lockInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FAFAFA',
    marginBottom: 8,
  },
  unlockBtn: {
    marginTop: 8,
    width: '100%',
    backgroundColor: '#E91E8C',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  unlockBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  // Main
  container: { flex: 1, backgroundColor: '#F7F8FA' },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive:     { borderBottomColor: '#E91E8C' },
  tabText:       { fontSize: 14, color: '#999', fontWeight: '600' },
  tabTextActive: { color: '#E91E8C' },

  scroll: { padding: 16 },

  sectionHeader: {
    marginTop: 20,
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  sectionTitle:    { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  sectionSubtitle: { fontSize: 12, color: '#999', marginTop: 3 },

  // Role card
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  roleCardLeft:  { flexDirection: 'row', alignItems: 'center', flex: 1 },
  roleAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0F8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#FFCCE8',
  },
  roleAvatarText:       { fontSize: 17, fontWeight: '700', color: '#E91E8C' },
  roleCardName:         { fontSize: 14, fontWeight: '700', color: '#1A1A2E' },
  roleCardDesignation:  { fontSize: 12, color: '#888', marginTop: 1 },
  roleCardId:           { fontSize: 10, color: '#BDBDBD', marginTop: 2 },
  roleCardActions:      { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnDanger: { backgroundColor: '#FFF0F0' },
  iconBtnText:   { fontSize: 16 },

  addRoleBtn: {
    borderWidth: 1.5,
    borderColor: '#E91E8C',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  addRoleBtnText: { color: '#E91E8C', fontWeight: '700', fontSize: 14 },

  changeMasterBtn: {
    backgroundColor: '#1A1A2E',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 20,
  },
  changeMasterBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Change log
  logEntry: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#E91E8C',
  },
  logAction: { fontSize: 12, fontWeight: '700', color: '#E91E8C', marginBottom: 2 },
  logDetail: { fontSize: 14, color: '#333', marginBottom: 4 },
  logMeta:   { fontSize: 11, color: '#AAA' },

  emptyText: { fontSize: 13, color: '#BBB', textAlign: 'center', marginVertical: 20 },

  // Saving overlay
  savingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingText: { marginTop: 12, color: '#E91E8C', fontWeight: '600' },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 36,
  },
  modalTitle:    { fontSize: 17, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  modalSubtitle: { fontSize: 13, color: '#888', marginBottom: 16 },

  inputLabel: { fontSize: 12, fontWeight: '600', color: '#555', marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#FAFAFA',
  },

  errorText: { color: '#E53935', fontSize: 12, marginTop: 6 },

  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText:  { color: '#555', fontWeight: '600' },
  confirmBtn: {
    flex: 2,
    backgroundColor: '#E91E8C',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  confirmText: { color: '#fff', fontWeight: '700' },
});