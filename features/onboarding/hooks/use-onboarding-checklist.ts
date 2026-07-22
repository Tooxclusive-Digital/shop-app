import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { OnboardingChecklist, OnboardingTaskKey } from "../types/onboarding.type";

export function useOnboardingChecklist() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const enabled = Boolean(session?.backendTokens?.accessToken);

  const { data: onboarding, isLoading } = useQuery<OnboardingChecklist>({
    queryKey: ["onboarding"],
    enabled,
    queryFn: async () => {
      const res = await axios.get("/api/company-settings/onboarding");
      return res.data.data as OnboardingChecklist;
    },
  });

  const { totalTasks, completedTasks, allCompleted } = useMemo(() => {
    if (!onboarding) {
      return { totalTasks: 0, completedTasks: 0, allCompleted: false };
    }
    const entries = Object.entries(onboarding) as [OnboardingTaskKey, boolean][];
    const total = entries.length;
    const completed = entries.filter(([, done]) => done).length;
    return {
      totalTasks: total,
      completedTasks: completed,
      allCompleted: total > 0 && completed === total,
    };
  }, [onboarding]);

  return { onboarding, isLoading, totalTasks, completedTasks, allCompleted };
}
