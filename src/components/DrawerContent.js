// src/components/DrawerContent.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  DrawerContentScrollView,
  DrawerItemList,
} from '@react-navigation/drawer';

export default function DrawerContent(props) {
  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>U</Text>
        </View>
        <Text style={styles.appName}>Unchecked</Text>
        <Text style={styles.appSub}>Admin Panel v1.0</Text>
      </View>

      <View style={styles.divider} />

      {/* All screens as flat list */}
      <DrawerItemList {...props} />

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>21 panels · India First Launch 🇮🇳</Text>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1A1A2E',
    paddingBottom: 20,
    flexGrow: 1,
  },
  header: {
    padding: 24,
    paddingTop: 50,
    alignItems: 'center',
    backgroundColor: '#1A1A2E',
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E91E8C',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#E91E8C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  logoText: { color: '#FFFFFF', fontSize: 30, fontWeight: 'bold' },
  appName:  { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', letterSpacing: 1 },
  appSub:   { color: '#E91E8C', fontSize: 12, marginTop: 4, letterSpacing: 0.5 },

  divider: {
    height: 1,
    backgroundColor: '#2A2A3E',
    marginHorizontal: 16,
    marginVertical: 12,
  },

  footer: {
    padding: 24,
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#2A2A3E',
  },
  footerText: { color: '#555566', fontSize: 12, textAlign: 'center' },
});