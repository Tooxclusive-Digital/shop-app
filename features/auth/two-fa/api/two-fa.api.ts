import { APP_VERSION_HEADERS } from "@/shared/api/app-version";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export interface VerifyCodePayload {
  code: string;
  tempToken: string | null;
}

export interface ResendCodePayload {
  tempToken: string | null;
}

export async function apiVerifyCode(payload: VerifyCodePayload) {
  const response = await fetch(`${BACKEND_URL}/api/auth/verify-code`, {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json", ...APP_VERSION_HEADERS },
  });

  const data = await response.json();
  return { data };
}

export async function apiResendCode(payload: ResendCodePayload) {
  const response = await fetch(`${BACKEND_URL}/api/auth/resend-code`, {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json", ...APP_VERSION_HEADERS },
  });

  const data = await response.json();
  return { data };
}
