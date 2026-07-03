import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type {
  BlogPost,
  BlogPostListRow,
  CreateBlogPostPayload,
} from "../types/blog-post.type";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export type GetBlogPostsParams = {
  storeId?: string;
  status?: "draft" | "published";
  search?: string;
  limit?: number;
  offset?: number;
};

export function useGetBlogPosts(params: GetBlogPostsParams = {}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["blog-posts", params],
    enabled,
    queryFn: async () => {
      const res = await axios.get("/api/blog-posts", { params });
      const payload = res.data.data ?? res.data;
      return {
        rows: (payload.rows ?? []) as BlogPostListRow[],
        count: Number(payload.count ?? 0),
      };
    },
  });
}

export function useGetBlogPost(id: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["blog-post", id],
    enabled: enabled && !!id,
    queryFn: async () => {
      const res = await axios.get(`/api/blog-posts/${id}`);
      return (res.data.data ?? res.data) as BlogPost;
    },
  });
}

export function useCreateBlogPost() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateBlogPostPayload) => {
      const body = { ...payload, slug: slugify(payload.title) };
      const res = await axios.post("/api/blog-posts", body);
      return (res.data.data ?? res.data) as BlogPost;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["blog-posts"] });
    },
  });
}

export function useUpdateBlogPost(id: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<CreateBlogPostPayload>) => {
      const res = await axios.patch(`/api/blog-posts/${id}`, payload);
      return (res.data.data ?? res.data) as BlogPost;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["blog-posts"] });
      qc.invalidateQueries({ queryKey: ["blog-post", id] });
    },
  });
}

export function useDeleteBlogPost() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/blog-posts/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["blog-posts"] });
    },
  });
}
