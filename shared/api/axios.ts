import Axios from "axios";
import { Platform } from "react-native";
import { APP_VERSION_HEADERS } from "./app-version";

const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;

// Guards against a build that skips its EAS profile (a bare `expo run`,
// wrong --profile flag) silently shipping with the LAN dev URL from the
// on-disk .env — that file is untracked and only meant for local runs,
// but nothing stops a raw build from picking it up. Any non-dev build
// pointed at plaintext http:// fails loudly here instead of every
// request silently failing (Android blocks cleartext by default anyway).
//
// Phones only. On the web (the public demo) the browser already refuses
// http:// calls from an https:// page, and a local test of the web build
// talks to a local backend.
if (
  Platform.OS !== "web" &&
  !__DEV__ &&
  backendUrl &&
  !backendUrl.startsWith("https://")
) {
  throw new Error(
    `EXPO_PUBLIC_BACKEND_URL must be https:// in a non-dev build, got: ${backendUrl}`,
  );
}

const axiosInstance = Axios.create({
  baseURL: backendUrl,
  timeout: 20000,
  headers: APP_VERSION_HEADERS,
});

export { axiosInstance };
