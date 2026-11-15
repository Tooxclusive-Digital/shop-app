import { useCallback, useEffect, useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";

export type DomainStatus = "idle" | "checking" | "available" | "taken" | "error";

/**
 * Whether a store address is free, checked half a second after the last
 * keystroke. A check that fails is "error", not "idle": setup says so and
 * offers to check again. It used to go quiet, and Continue then did
 * nothing until the address was edited.
 */
export function useDomainAvailability(fullDomain: string): {
  status: DomainStatus;
  recheck: () => void;
} {
  const axios = useAxiosAuth();
  const debounced = useDebounceValue(fullDomain, 500);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    status: DomainStatus;
  } | null>(null);
  const key = `${debounced}#${attempt}`;

  useEffect(() => {
    if (!debounced) return;
    let cancelled = false;
    axios
      .get("/api/setup/check-domain", { params: { domain: debounced } })
      .then(
        (res) => {
          if (!cancelled) {
            setResult({ key, status: res.data?.available ? "available" : "taken" });
          }
        },
        () => {
          if (!cancelled) setResult({ key, status: "error" });
        },
      );
    return () => {
      cancelled = true;
    };
  }, [debounced, key, axios]);

  const recheck = useCallback(() => setAttempt((n) => n + 1), []);

  // Still typing, or the answer for this address isn't back: checking.
  // (The last answer belongs to the address before.)
  const status: DomainStatus = !fullDomain
    ? "idle"
    : fullDomain !== debounced || result?.key !== key
      ? "checking"
      : result.status;

  return { status, recheck };
}
