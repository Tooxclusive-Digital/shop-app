import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

type AuthStorage = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

/**
 * The web build (the public demo) keeps the session in localStorage, the
 * same place a browser keeps any web app's login: expo-secure-store has
 * nothing behind it on the web, so every call there throws.
 */
const webStorage: AuthStorage = {
  getItemAsync: async (key) => window.localStorage.getItem(key),
  setItemAsync: async (key, value) => window.localStorage.setItem(key, value),
  deleteItemAsync: async (key) => window.localStorage.removeItem(key),
};

/** Where the signed-in session is saved: the keychain or keystore on a
 *  phone, localStorage on the web. */
export const authStorage: AuthStorage =
  Platform.OS === "web" ? webStorage : SecureStore;
