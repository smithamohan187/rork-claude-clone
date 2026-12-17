"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchPostById, createPost, updatePost, uploadPostVideo, type PostType } from "@/lib/api/services/posts.service";
import { toPlainMessage } from "@/lib/errors";
import { queueWelcomeToast } from "@/lib/welcomeToast";
import { isOwnerPageReady } from "@/lib/ownerPages";

export const MAX_CHARS = 500;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // the server's limit
const VIDEO_TYPES = /^video\/(mp4|quicktime|webm|x-msvideo)$/;

export const POST_TYPES: { value: PostType; label: string }[] = [
  { value: "promotion", label: "Promotion" },
  { value: "announcement", label: "Announcement" },
  { value: "general", label: "General" },
];

// Same accepted links as the app.
const VIDEO_LINK_PATTERNS = [
  /^https?:\/\/(www\.)?youtube\.com\/watch/i,
  /^https?:\/\/youtu\.be\//i,
  /^https?:\/\/(www\.)?vimeo\.com\//i,
  /^https?:\/\/(www\.)?tiktok\.com\//i,
  /^https?:\/\/(www\.)?dailymotion\.com\//i,
  /^https?:\/\/(www\.)?facebook\.com\/.*\/videos\//i,
  /^https?:\/\/(www\.)?instagram\.com\/(reel|p)\//i,
  /^https?:\/\/.*\.(mp4|mov|webm|avi)(\?.*)?$/i,
];

// A post has a photo OR a video, never both.
export type PendingVideo = { kind: "link"; url: string } | { kind: "upload"; file: File };

// Everything behind "Create Post" (mode "create") and "Edit Post" (mode "edit")
// (web version of the Post tab of app/create-post.tsx and app/edit-post/[id].tsx).
export function usePostForm(mode: "create" | "edit", postId?: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";

  const existing = useQuery({
    queryKey: ["post-to-edit", postId],
    queryFn: () => fetchPostById(postId as string),
    enabled: mode === "edit" && Boolean(user) && isBusiness && Boolean(postId),
    staleTime: 0,
    retry: false,
  });
  const original = existing.data ?? null;

  // What the person typed; null = "not changed yet, show what is saved".
  const [titleEdit, setTitleEdit] = useState<string | null>(null);
  const [contentEdit, setContentEdit] = useState<string | null>(null);
  const [typeEdit, setTypeEdit] = useState<PostType | null>(null);
  const title = titleEdit ?? original?.title ?? "";
  const content = contentEdit ?? original?.content ?? "";
  const postType: PostType = typeEdit ?? original?.post_type ?? "general";

  // Media. imageUrl: the chosen / current picture (an address); video: what is attached now.
  const [imageEdit, setImageEdit] = useState<string | null | undefined>(undefined); // undefined = unchanged
  const [videoEdit, setVideoEdit] = useState<PendingVideo | null | undefined>(undefined); // undefined = unchanged
  const imageUrl = imageEdit === undefined ? (original?.image_url ?? null) : imageEdit;
  const savedVideo = original?.video_url && original.video_type ? { url: original.video_url, type: original.video_type } : null;
  const video: PendingVideo | { kind: "saved"; url: string; type: "upload" | "link" } | null =
    videoEdit === undefined ? (savedVideo ? { kind: "saved", ...savedVideo } : null) : videoEdit;
  const [tabEdit, setTabEdit] = useState<"photo" | "video" | null>(null);
  const mediaTab: "photo" | "video" = tabEdit ?? (video ? "video" : "photo");

  const [videoLinkError, setVideoLinkError] = useState<string | null>(null);
  const [videoFileError, setVideoFileError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ title?: string; content?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // If the post was created but its picture/video failed, a retry must not create a second post.
  const [createdId, setCreatedId] = useState<string | null>(null);

  // Customers have no posts to write.
  useEffect(() => {
    if (!authLoading && user && !isBusiness) router.replace("/feed");
  }, [authLoading, user, isBusiness, router]);

  function choosePhoto(url: string | null) {
    setImageEdit(url);
    if (url) setVideoEdit(null);
  }

  function addVideoLink(raw: string): boolean {
    const url = raw.trim();
    if (!url) {
      setVideoLinkError("Please enter a video URL");
      return false;
    }
    if (!VIDEO_LINK_PATTERNS.some((p) => p.test(url))) {
      setVideoLinkError("Enter a valid video URL (YouTube, Vimeo, TikTok, etc.)");
      return false;
    }
    setVideoLinkError(null);
    setVideoEdit({ kind: "link", url });
    setImageEdit(null);
    return true;
  }

  function chooseVideoFile(file: File | null) {
    setVideoFileError(null);
    if (!file) return;
    if (!VIDEO_TYPES.test(file.type)) {
      setVideoFileError("Unsupported file. Please choose an MP4, MOV or WebM video.");
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setVideoFileError("This video is over 100MB. Please choose a shorter video or compress it before uploading.");
      return;
    }
    setVideoEdit({ kind: "upload", file });
    setImageEdit(null);
  }

  function removeVideo() {
    setVideoEdit(null);
  }

  async function save() {
    setSubmitError(null);
    const e: { title?: string; content?: string } = {};
    const text = content.trim();
    if (mode === "edit" && !title.trim()) e.title = "Title is required";
    if (!text) e.content = mode === "create" ? "Please write something for your post." : "Content is required";
    else if (text.length > MAX_CHARS) e.content = `Please keep your post under ${MAX_CHARS} characters.`;
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSaving(true);
    let id = createdId ?? postId ?? null;
    try {
      if (mode === "create" && !id) {
        // Like the app, the title is the start of the text.
        const autoTitle = text.length > 60 ? `${text.slice(0, 60)}…` : text;
        const post = await createPost({ title: autoTitle, content: text, post_type: postType });
        id = post.id;
        setCreatedId(post.id);
      }
      if (!id) return;

      // One update for the text, the picture and the video link / removals.
      const payload: Parameters<typeof updatePost>[1] = {};
      if (mode === "edit") {
        payload.title = title.trim();
        payload.content = text;
        payload.post_type = postType;
      }
      if (imageEdit !== undefined) payload.image_url = imageEdit;
      if (videoEdit !== undefined) {
        if (videoEdit?.kind === "link") {
          payload.video_url = videoEdit.url;
          payload.video_type = "link";
        } else if (videoEdit === null || videoEdit.kind === "upload") {
          // Removed, or replaced by a file (the file upload below sets the new address).
          payload.video_url = null;
          payload.video_type = null;
        }
      }
      if (Object.keys(payload).length > 0) await updatePost(id, payload);
      if (videoEdit?.kind === "upload") await uploadPostVideo(id, videoEdit.file);

      await queryClient.invalidateQueries({ queryKey: ["post"] });
      await queryClient.invalidateQueries({ queryKey: ["post-to-edit"] });
      await queryClient.invalidateQueries({ queryKey: ["business-summary"] });
      await queryClient.invalidateQueries({ queryKey: ["business-content"] });
      await queryClient.invalidateQueries({ queryKey: ["feed"] });
      queueWelcomeToast(mode === "create" ? "Post published!" : "Post updated!");
      router.replace(isOwnerPageReady("/business/content") ? "/business/content?tab=posts" : `/posts/${id}`);
    } catch (err) {
      setSaving(false);
      const message = err instanceof Error ? err.message : "";
      if (/file too large/i.test(message)) {
        setSubmitError("This video is over 100MB. Please choose a shorter video or compress it before uploading.");
      } else if (mode === "create" && id) {
        setSubmitError(`Your post was published, but its picture or video could not be added: ${toPlainMessage(err, "please try again")}. Press Post again to retry.`);
      } else {
        setSubmitError(toPlainMessage(err, mode === "create" ? "Failed to publish your post. Please try again." : "Failed to update your post. Please try again."));
      }
    }
  }

  return {
    isBusiness,
    isLoading: authLoading || !user || (isBusiness && mode === "edit" && existing.isPending),
    loadError: mode === "edit" && existing.isError ? toPlainMessage(existing.error, "Post not found.") : null,
    retry: () => existing.refetch(),
    title,
    setTitle: (v: string) => {
      setTitleEdit(v);
      setErrors((x) => ({ ...x, title: undefined }));
    },
    content,
    setContent: (v: string) => {
      setContentEdit(v);
      setErrors((x) => ({ ...x, content: undefined }));
    },
    postType,
    setPostType: setTypeEdit,
    imageUrl,
    choosePhoto,
    video,
    addVideoLink,
    chooseVideoFile,
    removeVideo,
    videoLinkError,
    videoFileError,
    mediaTab,
    setMediaTab: setTabEdit,
    errors,
    submitError,
    clearSubmitError: () => setSubmitError(null),
    saving,
    save,
    saveLabel: mode === "create" ? "Post" : "Save Changes",
    cancelHref: isOwnerPageReady("/business/content") ? "/business/content?tab=posts" : "/dashboard",
  };
}
