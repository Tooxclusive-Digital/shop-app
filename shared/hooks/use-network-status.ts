import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { onlineManager } from "@tanstack/react-query";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

// NetInfo (both its event listeners and polled fetch()) proved unreliable
// on-device here: after a Wi-Fi off/on cycle it kept reporting offline
// while other apps recovered, which left onlineManager pinned false — so
// every query stayed paused and the offline banner never cleared. Instead
// of trusting a native connectivity oracle, probe the thing we actually
// care about: our own backend, over the same network stack the real API
// calls use. Any HTTP response (even a 404) proves the network path works;
// only a network-level failure/timeout counts as offline.
const POLL_MS = 20000;
const PROBE_TIMEOUT_MS = 4000;

async function probeBackend(): Promise<boolean> {
  if (!BACKEND_URL) return true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    await fetch(`${BACKEND_URL}/api`, {
      method: "HEAD",
      signal: controller.signal,
      // A cached response would defeat the point of the probe.
      cache: "no-store",
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// Single shared poller drives both React Query's onlineManager and any
// UI subscribed via useNetworkStatus, so there's one source of truth.
type Subscriber = (online: boolean) => void;
const subscribers = new Set<Subscriber>();
let lastOnline = true;
let polling = false;

async function pollOnce() {
  const online = await probeBackend();
  if (online !== lastOnline) {
    lastOnline = online;
    onlineManager.setOnline(online);
    subscribers.forEach((fn) => fn(online));
  }
}

function ensurePolling() {
  if (polling) return;
  polling = true;
  pollOnce();
  setInterval(pollOnce, POLL_MS);
  AppState.addEventListener("change", (next) => {
    if (next === "active") pollOnce();
  });
}

ensurePolling();

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(lastOnline);

  useEffect(() => {
    setIsOnline(lastOnline);
    subscribers.add(setIsOnline);
    return () => {
      subscribers.delete(setIsOnline);
    };
  }, []);

  return isOnline;
}
