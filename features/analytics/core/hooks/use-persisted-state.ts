import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export function usePersistedState<T>(
  key: string,
  defaultValue: T,
): [T, (v: T) => void] {
  const [state, setState] = useState<T>(defaultValue);

  useEffect(() => {
    AsyncStorage.getItem(key).then((stored) => {
      if (stored) {
        try {
          setState(JSON.parse(stored) as T);
        } catch {
          setState(defaultValue);
        }
      }
    });
  }, [key]);

  const set = (v: T) => {
    setState(v);
    AsyncStorage.setItem(key, JSON.stringify(v)).catch(() => {});
  };

  return [state, set];
}
