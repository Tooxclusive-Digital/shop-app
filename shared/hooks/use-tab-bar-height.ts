import { useSafeAreaInsets } from "react-native-safe-area-context";

export function useTabBarHeight() {
  const insets = useSafeAreaInsets();
  return 52 + 12 + (insets.bottom > 0 ? insets.bottom : 16) + 8;
}
