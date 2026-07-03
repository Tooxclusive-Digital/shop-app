import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  Review,
  ReviewQuery,
  UpdateReviewPayload,
} from "../types/review.type";

export type ReviewsResponse = {
  items: Review[];
  total: number;
  limit: number;
  offset: number;
};

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetReviews(params: ReviewQuery = {}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  const apiParams = {
    ...params,
    search: params.search?.trim() || undefined,
    limit: params.limit ?? 50,
    offset: params.offset ?? 0,
    storeId: params.storeId || undefined,
    isApproved:
      typeof params.isApproved === "boolean"
        ? params.isApproved
          ? "true"
          : "false"
        : undefined,
  };

  return useQuery({
    queryKey: ["reviews", apiParams],
    enabled,
    staleTime: 10_000,
    queryFn: async (): Promise<ReviewsResponse> => {
      const res = await axios.get("/api/catalog/reviews", {
        params: apiParams,
      });
      const raw = res.data.data ?? res.data;
      if (Array.isArray(raw)) {
        return {
          items: raw as Review[],
          total: raw.length,
          limit: apiParams.limit!,
          offset: apiParams.offset!,
        };
      }
      return raw as ReviewsResponse;
    },
  });
}

export function useUpdateReview(reviewId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateReviewPayload) => {
      const res = await axios.patch(
        `/api/catalog/reviews/${reviewId}`,
        payload,
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["reviews-count"] });
    },
  });
}

export function useReviewCounts(params: { search?: string; storeId?: string }) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  const base = {
    limit: 1,
    offset: 0,
    search: params.search,
    storeId: params.storeId,
  };

  const fetchTotal = async (extra?: Record<string, any>) => {
    const res = await axios.get("/api/catalog/reviews", {
      params: { ...base, ...extra },
    });
    const data = res.data.data ?? res.data;
    return Number(data.total ?? 0);
  };

  const all = useQuery({
    queryKey: ["reviews-count", "all", base],
    enabled,
    staleTime: 10_000,
    queryFn: () => fetchTotal(),
  });

  const approved = useQuery({
    queryKey: ["reviews-count", "approved", base],
    enabled,
    staleTime: 10_000,
    queryFn: () => fetchTotal({ isApproved: "true" }),
  });

  const pending = useQuery({
    queryKey: ["reviews-count", "pending", base],
    enabled,
    staleTime: 10_000,
    queryFn: () => fetchTotal({ isApproved: "false" }),
  });

  return {
    all: all.data ?? 0,
    approved: approved.data ?? 0,
    pending: pending.data ?? 0,
  };
}
