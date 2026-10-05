import { Stack } from "expo-router";
import SetupClient from "@/features/setup/ui/setup-client";

export default function SetupPage() {
  return (
    <>
      {/* No swipe back: setup can't be left half-done. AuthRedirect would
          send an owner straight back here anyway, after a flash of home. */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <SetupClient />
    </>
  );
}
