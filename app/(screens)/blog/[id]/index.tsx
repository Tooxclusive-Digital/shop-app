import { useLocalSearchParams } from "expo-router";
import { BlogPostDetailScreen } from "@/features/blog/ui/blog-post-detail-screen";

export default function BlogPostRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <BlogPostDetailScreen postId={id} />;
}
