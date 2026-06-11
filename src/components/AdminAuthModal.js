// src/components/AdminAuthModal.js
//
// SHARED admin authentication modal.
// Drop this in src/components/ and import it on every screen.
//
// USAGE:
//   import AdminAuthModal from '../../components/AdminAuthModal';
//
//   <AdminAuthModal
//     visible={authVisible}
//     onCancel={() => setAuthVisible(false)}
//     onSuccess={(role) => {
//       setAuthVisible(false);
//       // role = { id, label }  — use role.label for the change log
//       handleSave(role);
//     }}
//   />

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// Fallback roles used ONLY if Firebase hasn't been seeded yet.
// Once AdminRoleManager saves roles, this is never used.
const FALLBACK_ROLES = [
  { id: 'admin',   label: 'Admin',    password: 'admin123' },
];

export default function AdminAuthModal({ visible, onCancel, onSuccess }) {
  const [roles, setRoles]           = useState([]);
  const [loading, setLoading]       = useState(false);
  const [selectedRole, setSelected] = useState('');
  const [password, setPassword]     = useState('');
  const [error, setError]           = useState('');

  // Fetch roles from Firebase every time the modal opens
  useEffect(() => {
    if (!visible) return;
    setSelected('');
    setPassword('');
    setError('');
    setLoading(true);

    const fetchRoles = async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'adminRoles'));
        if (snap.exists() && Array.isArray(snap.data().roles) && snap.data().roles.length > 0) {
          setRoles(snap.data().roles);
        } else {
          setRoles(FALLBACK_ROLES);
        }
      } catch {
        setRoles(FALLBACK_ROLES);
      } finally {
        setLoading(false);
      }
    };

    fetchRoles();
  }, [visible]);

  const handleConfirm = () => {
    const role = roles.find(r => r.id === selectedRole);
    if (!role)               { setError('Please select your role.'); return; }
    if (password !== role.password) { setError('Incorrect password.'); return; }
    onSuccess({ id: role.id, label: role.label });
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={s.overlay}>
        <View style={s.box}>
          <Text style={s.title}>Admin Authorisation</Text>
          <Text style={s.subtitle}>Select your role and enter your password to save.</Text>

          {loading ? (
            <ActivityIndicator color="#E91E8C" style={{ marginVertical: 24 }} />
          ) : (
            <ScrollView style={s.roleList} showsVerticalScrollIndicator={false}>
              {roles.map(role => (
                <TouchableOpacity
                  key={role.id}
                  style={[s.roleOption, selectedRole === role.id && s.roleOptionSelected]}
                  onPress={() => { setSelected(role.id); setError(''); }}
                >
                  <View style={s.roleRow}>
                    <View style={[s.radioOuter, selectedRole === role.id && s.radioOuterSelected]}>
                      {selectedRole === role.id && <View style={s.radioInner} />}
                    </View>
                    <View>
                      <Text style={[s.roleName, selectedRole === role.id && s.roleNameSelected]}>
                        {role.label}
                      </Text>
                      {role.designation ? (
                        <Text style={s.roleDesignation}>{role.designation}</Text>
                      ) : null}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <TextInput
            style={s.passwordInput}
            placeholder="Password"
            placeholderTextColor="#aaa"
            secureTextEntry
            value={password}
            onChangeText={t => { setPassword(t); setError(''); }}
          />

          {error ? <Text style={s.error}>{error}</Text> : null}

          <View style={s.actions}>
            <TouchableOpacity style={s.cancelBtn} onPress={onCancel}>
              <Text style={s.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.confirmBtn} onPress={handleConfirm}>
              <Text style={s.confirmText}>Confirm & Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  box: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 24,
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
  },
  title:    { fontSize: 18, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 16 },

  roleList: { maxHeight: 200, marginBottom: 12 },

  roleOption: {
    borderWidth: 1,
    borderColor: '#E8E8E8',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginBottom: 8,
    backgroundColor: '#FAFAFA',
  },
  roleOptionSelected: {
    borderColor: '#E91E8C',
    backgroundColor: '#FFF0F8',
  },
  roleRow:          { flexDirection: 'row', alignItems: 'center' },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#CCC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioOuterSelected: { borderColor: '#E91E8C' },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#E91E8C',
  },
  roleName:         { fontSize: 14, fontWeight: '600', color: '#333' },
  roleNameSelected: { color: '#E91E8C' },
  roleDesignation:  { fontSize: 11, color: '#999', marginTop: 1 },

  passwordInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#333',
    marginBottom: 6,
    backgroundColor: '#FAFAFA',
  },
  error: { color: '#E53935', fontSize: 12, marginBottom: 8 },

  actions:      { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText:  { color: '#555', fontWeight: '600', fontSize: 14 },
  confirmBtn: {
    flex: 2,
    backgroundColor: '#E91E8C',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});