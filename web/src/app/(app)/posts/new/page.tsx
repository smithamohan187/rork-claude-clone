import type { Metadata } from "next";
import { PostForm } from "@/components/posts/PostForm";

export const metadata: Metadata = { title: "Create Post" };
export const instant = false;

// Write a new post (web version of the Post tab of app/create-post.tsx). Business accounts only.
export default function NewPostPage() {
  return <PostForm mode="create" />;
}
