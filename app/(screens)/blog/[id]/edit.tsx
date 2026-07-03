import { useLocalSearchParams } from "expo-router";
import { EditBlogPostScreen } from "@/features/blog/ui/edit-blog-post-screen";

export default function EditBlogPostRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditBlogPostScreen postId={id} />;
}
