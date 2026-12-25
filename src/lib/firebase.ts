import * as SecureStore from 'expo-secure-store';
import { getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import {
  getAuth,
  // @ts-expect-error Exists only in the React Native build, so Firebase's types leave it out.
  getReactNativePersistence,
  initializeAuth,
  inMemoryPersistence,
  type Auth,
  type Persistence,
  type ReactNativeAsyncStorage,
} from 'firebase/auth';
import { Platform } from 'react-native';

// Expo only fills in variables that are written out in full, like these.
const options: FirebaseOptions = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

if (!options.apiKey || !options.projectId || !options.appId) {
  throw new Error('Firebase settings are missing. Copy .env.example to .env, fill it in, then restart Expo.');
}

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/** Firebase puts ":" and "[" in its keys, which SecureStore rejects. */
function storeKey(key: string): string {
  return key.replace(/[^\w.-]/g, '_');
}

const secureStorage: ReactNativeAsyncStorage = {
  getItem: (key) => SecureStore.getItemAsync(storeKey(key), STORE_OPTIONS),
  setItem: (key, value) => SecureStore.setItemAsync(storeKey(key), value, STORE_OPTIONS),
  removeItem: (key) => SecureStore.deleteItemAsync(storeKey(key), STORE_OPTIONS),
};

function createAuth(name: string, persistence: Persistence): Auth {
  // Fast Refresh can run this file again while the Firebase apps still exist.
  const existing = getApps().find((app) => app.name === name);
  return existing ? getAuth(existing) : initializeAuth(initializeApp(options, name), { persistence });
}

/** The account using the app. Kept in memory only, so every launch starts signed out. */
export const auth = createAuth('[DEFAULT]', inMemoryPersistence);

/** The account linked to biometric sign-in: the only one saved on this device. */
export const biometricAuth = createAuth(
  'biometrics',
  Platform.OS === 'web' ? inMemoryPersistence : getReactNativePersistence(secureStorage),
);

/** The email of the account saved on this device, read without waiting for Firebase. */
export async function savedBiometricEmail(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const saved = await secureStorage.getItem(`firebase:authUser:${options.apiKey}:${biometricAuth.name}`);
    return saved ? JSON.parse(saved).email : null;
  } catch {
    return null;
  }
}
