import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

type AppMode = "admin" | "pos";

type POSStore = {
  mode: AppMode;
  setMode: (mode: AppMode) => Promise<void>;
  hydrate: () => Promise<void>;
};

const MODE_KEY = "app_mode";

export const usePOSStore = create<POSStore>((set) => ({
  mode: "admin",

  setMode: async (mode) => {
    await AsyncStorage.setItem(MODE_KEY, mode);
    set({ mode });
  },

  hydrate: async () => {
    try {
      const stored = await AsyncStorage.getItem(MODE_KEY);
      if (stored === "admin" || stored === "pos") {
        set({ mode: stored });
      }
    } catch {
      // default to admin
    }
  },
}));
