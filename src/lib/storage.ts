import Storage from 'expo-sqlite/kv-store';
import { createJSONStorage, type StateStorage } from 'zustand/middleware';

// Synchronous SQLite-backed key/value store, so persisted Zustand stores are
// hydrated before the first render (no loading flash). Works in Expo Go.
const kvStorage: StateStorage = {
  getItem: (key) => Storage.getItemSync(key),
  setItem: (key, value) => Storage.setItemSync(key, value),
  removeItem: (key) => {
    Storage.removeItemSync(key);
  },
};

export const persistStorage = createJSONStorage(() => kvStorage);
