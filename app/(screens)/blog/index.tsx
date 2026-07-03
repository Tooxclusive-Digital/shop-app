import { BlogPostsScreen } from "@/features/blog/ui/blog-posts-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";

export default function BlogRoute() {
  return (
    <PlanScreenGate feature="blogPosts" featureName="Blog Posts">
      <BlogPostsScreen />
    </PlanScreenGate>
  );
}
