import { useEffect, useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";

export type DomainStatus = "idle" | "checking" | "available" | "taken";

export function useDomainAvailability(fullDomain: string): DomainStatus {
  const axios = useAxiosAuth();
  const [status, setStatus] = useState<DomainStatus>("idle");
  const debounced = useDebounceValue(fullDomain, 500);

  useEffect(() => {
    if (!debounced) {
      setStatus("idle");
      return;
    }

    let cancelled = false;
    setStatus("checking");

    axios
      .get("/api/setup/check-domain", { params: { domain: debounced } })
      .then((res) => {
        if (!cancelled) {
          setStatus(res.data?.available ? "available" : "taken");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("idle");
      });

    return () => {
      cancelled = true;
    };
  }, [debounced, axios]);

  return status;
}
