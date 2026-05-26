import { getApps, initializeApp } from '@react-native-firebase/app';

// Ensure the default Firebase app exists before any Firebase module is used.
if (!getApps().length) {
  initializeApp();
}
