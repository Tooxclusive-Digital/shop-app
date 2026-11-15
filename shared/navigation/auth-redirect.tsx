import { useEffect } from "react";
import { useRootNavigationState, useRouter, useSegments } from "expo-router";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStores } from "@/shared/hooks/use-stores";
import { IS_DEMO } from "@/features/demo/is-demo";

/**
 * Keeps the user on the right side of sign-in and setup:
 * - signed out -> the auth screens;
 * - an owner who hasn't finished setup -> /setup;
 * - signed in and set up, but on an auth screen or /setup -> the tabs.
 * Anywhere else is left alone.
 *
 * Replaces the root layout's always-mounted <Redirect>s. Those re-ran on
 * every render of the root layout (Redirect uses useFocusEffect with an
 * inline callback, so the effect changes each render), and the root layout
 * re-renders on any auth-store change — a token refresh included. So
 * coming back to the app after the 10-minute token expired, or relaunching
 * it, sent an owner mid-setup to the home screen with no store and no way
 * back. This acts only when one of the conditions above is broken.
 *
 * Mirrors admin: only owners are sent to setup (invited staff never run
 * it). Mount once, as a sibling of the root <Stack>.
 */
export function AuthRedirect() {
  const router = useRouter();
  const segments = useSegments();
  const navReady = !!useRootNavigationState()?.key;

  const status = useAuthStore((s) => s.status);
  const isOwner = useAuthStore((s) => s.session?.user.role === "owner");
  const onboardingCompleted = useAuthStore(
    (s) => s.session?.user.onboardingCompleted,
  );
  const setOnboardingCompleted = useAuthStore((s) => s.setOnboardingCompleted);

  // The server decides, not the saved session: a session saved before the
  // flag existed has none, and one saved mid-setup says false even if the
  // owner finished on the web since. No store means setup isn't done — the
  // setup screen creates the first store as its last step. Always fetched
  // fresh, so a cached empty list can't send a set-up owner back to setup.
  const checkStores = status === "authenticated" && isOwner;
  const { stores, isError, isFetchedAfterMount } = useStores(
    checkStores ? { refetchOnMount: "always" } : undefined,
  );

  useEffect(() => {
    if (!checkStores || !isFetchedAfterMount || isError) return;
    const hasStore = stores.length > 0;
    if (hasStore !== onboardingCompleted) {
      void setOnboardingCompleted(hasStore);
    }
  }, [
    checkStores,
    isFetchedAfterMount,
    isError,
    stores.length,
    onboardingCompleted,
    setOnboardingCompleted,
  ]);

  const needsSetup = isOwner && onboardingCompleted === false;
  const inAuth = segments[0] === "(auth)";
  const onWelcome = inAuth && (segments as string[])[1] === "welcome";
  const onSetup = (segments as string[]).includes("setup");

  useEffect(() => {
    if (!navReady) return;

    if (status === "unauthenticated") {
      // The demo has no sign-in or sign-up screens: its welcome screen
      // signs the visitor in.
      if (!inAuth || (IS_DEMO && !onWelcome)) {
        router.replace("/(auth)/welcome");
      }
      return;
    }
    if (status !== "authenticated") return;

    if (needsSetup) {
      if (!onSetup) router.replace("/(screens)/setup");
      return;
    }
    if (inAuth || onSetup) router.replace("/(drawer)/(tabs)");
  }, [navReady, status, needsSetup, inAuth, onWelcome, onSetup, router]);

  return null;
}
