import { Suspense } from "react";
import { PostDetailView } from "@/components/posts/PostDetailView";

// The page content only shows once the visitor is known to be signed in (checked in the browser),
// so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Post page (web version of app/view-post.tsx). The layout makes sure the visitor is signed in;
// the post itself is loaded in the browser after that.
export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <Suspense fallback={<main className="flex-1" />}>
        <PostLoader params={params} />
      </Suspense>
    </div>
  );
}

// Reads the post id from the address and hands it to the page.
async function PostLoader({ params }: { params: PageProps<"/posts/[id]">["params"] }) {
  const { id } = await params;
  return <PostDetailView id={id} />;
}
