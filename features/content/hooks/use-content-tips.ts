import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { ContentTip } from "../types/content-tip.type";

type PlatformPost = {
  id: string;
  title: string;
  excerpt: string | null;
  body: string;
  coverImageUrl: string | null;
  category: ContentTip["category"];
  slug: string;
};

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

const BLOG_BASE_URL = "https://salescenta.com/blog";

export function useContentTips() {
  const axios = useAxiosAuth();

  const query = useQuery({
    queryKey: ["content", "platform-posts"],
    staleTime: 60 * 60 * 1000, // 1h — backend itself caches this for 24h
    queryFn: async () => {
      const res = await axios.get("/api/content/platform-posts", {
        params: { limit: 10 },
      });
      const posts = (res.data.data ?? res.data)?.items as PlatformPost[];

      return posts.map(
        (post): ContentTip => ({
          id: post.id,
          category: post.category,
          title: post.title,
          body: post.excerpt || stripHtml(post.body),
          imageUrl: post.coverImageUrl ?? undefined,
          ctaUrl: `${BLOG_BASE_URL}/${post.slug}`,
        }),
      );
    },
  });

  return {
    data: query.data ?? [],
    isLoading: query.isLoading,
  };
}
