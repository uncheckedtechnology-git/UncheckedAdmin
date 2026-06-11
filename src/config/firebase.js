// src/config/firebase.js

import { initializeApp } from 'firebase/app';

import { getFirestore } from 'firebase/firestore';

import {
  initializeAuth,
  getReactNativePersistence,
} from 'firebase/auth';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { getStorage } from 'firebase/storage';

import { getRemoteConfig } from 'firebase/remote-config';

const firebaseConfig = {
  apiKey: "AIzaSyCISX8i7F8hUbcqjwFLcAc1wEgZ8TmP7Ow",
  authDomain: "uncheckedapp.firebaseapp.com",
  projectId: "uncheckedapp",
  storageBucket: "uncheckedapp.firebasestorage.app",
  messagingSenderId: "507140642439",
  appId: "1:507140642439:web:8a385254e5d23b8dabca22",
  measurementId: "G-1RLR9MCVSL"
};

const app = initializeApp(firebaseConfig);

// Firestore
export const db = getFirestore(app);

// Auth with persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Storage
export const storage = getStorage(app);

// Remote Config
export const remoteConfig = getRemoteConfig(app);

export default app;