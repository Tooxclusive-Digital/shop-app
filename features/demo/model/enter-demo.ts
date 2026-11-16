import { Session } from "@/shared/types/session.types";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export type EnterDemoResult =
  | { status: "entered"; session: Session }
  /** The store is being rebuilt (every night), or isn't built yet. */
  | { status: "rebuilding" }
  /** Too many visits from one network: the backend allows 20 in 10
   *  minutes per address. */
  | { status: "busy" };

let inFlight: Promise<EnterDemoResult> | null = null;

/**
 * Signs the visitor into the demo store. POST /api/demo/enter answers
 * like a password login, so the session is saved the same way (see
 * useLogin). Throws on anything but a session, a rebuild or a 429.
 *
 * One request at a time: on arrival the welcome screen mounts twice (once
 * under the tabs as the stack's first route, once where AuthRedirect
 * sends the visitor), and both ask.
 */
export function enterDemo(): Promise<EnterDemoResult> {
  inFlight ??= request().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function request(): Promise<EnterDemoResult> {
  const res = await fetch(`${BACKEND_URL}/api/demo/enter`, { method: "POST" });
  if (res.status === 503) return { status: "rebuilding" };
  if (res.status === 429) return { status: "busy" };
  if (!res.ok) throw new Error(`demo enter: ${res.status}`);

  const body = await res.json();
  const data = body?.data ?? body;
  if (!data?.user || !data?.backendTokens) {
    throw new Error("demo enter: no session in the response");
  }

  return {
    status: "entered",
    session: {
      user: {
        ...data.user,
        permissions: data.permissions ?? [],
        onboardingCompleted: data.onboardingCompleted,
      },
      backendTokens: {
        ...data.backendTokens,
        accessTokenExpiresAt: Date.now() + data.backendTokens.expiresIn * 1000,
      },
    },
  };
}
