import type { Metadata } from "next";
import { Suspense } from "react";
import { PostForm } from "@/components/posts/PostForm";

export const metadata: Metadata = { title: "Edit Post" };
export const instant = false;

// Change one of your posts (web version of app/edit-post/[id].tsx). Business accounts only.
export default function EditPostPage({ params }: PageProps<"/posts/[id]/edit">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <EditPostLoader params={params} />
    </Suspense>
  );
}

async function EditPostLoader({ params }: { params: PageProps<"/posts/[id]/edit">["params"] }) {
  const { id } = await params;
  return <PostForm mode="edit" postId={id} />;
}
