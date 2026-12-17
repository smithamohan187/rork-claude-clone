"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, FileText, Film, ImagePlus, Link2, Loader2, Megaphone, Play, Trash2, Upload } from "lucide-react";
import { MAX_CHARS, POST_TYPES, usePostForm } from "@/hooks/usePostForm";
import type { PostType } from "@/lib/api/services/posts.service";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";
import { ComposerTabs } from "@/components/posts/ComposerTabs";
import { PhotoPicker } from "@/components/media/PhotoPicker";

const INPUT =
  "w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60";
const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";
const HEADING = "mb-3 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase";
const PILL = "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-5 text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60";

const TYPE_ICON: Record<PostType, typeof Megaphone> = { promotion: Megaphone, announcement: Bell, general: FileText };

function platformOf(url: string): string {
  if (/youtube\.com|youtu\.be/i.test(url)) return "YouTube";
  if (/vimeo\.com/i.test(url)) return "Vimeo";
  if (/tiktok\.com/i.test(url)) return "TikTok";
  if (/dailymotion\.com/i.test(url)) return "Dailymotion";
  if (/facebook\.com/i.test(url)) return "Facebook";
  if (/instagram\.com/i.test(url)) return "Instagram";
  return "Video";
}

// The video part: a pasted link, or a file from the computer.
function VideoPicker({ f }: { f: ReturnType<typeof usePostForm> }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState("");
  const v = f.video;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor="pf-vlink" className="mb-1 flex items-center gap-2 text-[14px] font-semibold">
          <Link2 size={16} aria-hidden /> Add a video link
        </label>
        <p className="mb-2 text-[13px] text-muted-foreground">Paste a link from YouTube, Vimeo, TikTok, Instagram, or any direct video address.</p>
        <div className="flex gap-2">
          <input
            id="pf-vlink"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            placeholder="https://www.youtube.com/watch?v=…"
            value={link}
            aria-invalid={f.videoLinkError ? true : undefined}
            onChange={(ev) => setLink(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter") {
                ev.preventDefault();
                if (f.addVideoLink(link)) setLink("");
              }
            }}
            className={`${INPUT} h-11 min-w-0 flex-1`}
          />
          <button type="button" onClick={() => { if (f.addVideoLink(link)) setLink(""); }} className="min-h-11 cursor-pointer rounded-full bg-brand-dark px-5 text-[14px] font-bold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40">
            Add
          </button>
        </div>
        {f.videoLinkError ? <p role="alert" className="mt-1 text-[13px] text-destructive">{f.videoLinkError}</p> : null}
      </div>

      <div>
        <input
          ref={fileInput}
          type="file"
          accept="video/mp4,video/quicktime,video/webm"
          className="sr-only"
          aria-label="Choose a video file"
          onChange={(ev) => {
            f.chooseVideoFile(ev.target.files?.[0] ?? null);
            ev.target.value = "";
          }}
        />
        <button type="button" onClick={() => fileInput.current?.click()} className={PILL}>
          <Upload size={16} aria-hidden /> Upload a video file
        </button>
        <p className="mt-1 text-[12px] text-muted-foreground">MP4, MOV or WebM, up to 100MB. It uploads when you press {f.saveLabel}.</p>
        {f.videoFileError ? <p role="alert" className="mt-1 text-[13px] text-destructive">{f.videoFileError}</p> : null}
      </div>

      {v ? (
        <div className="flex items-center gap-3 rounded-xl bg-input-fill p-3">
          <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-dark text-white">
            <Play size={16} fill="currentColor" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold">
              {v.kind === "upload" ? "Video from your computer" : v.kind === "saved" && v.type === "upload" ? "Uploaded video" : platformOf(v.url)}
              {v.kind === "saved" ? " (current)" : ""}
            </p>
            <p className="truncate text-[12px] text-muted-foreground">{v.kind === "upload" ? v.file.name : v.kind === "saved" && v.type === "upload" ? "Stored with your post" : v.url}</p>
          </div>
          <button type="button" onClick={f.removeVideo} aria-label="Remove the video" className="flex size-10 cursor-pointer items-center justify-center rounded-full text-destructive outline-none hover:bg-error-tint focus-visible:ring-4 focus-visible:ring-destructive/30">
            <Trash2 size={16} aria-hidden />
          </button>
        </div>
      ) : null}
    </div>
  );
}

// "Create Post" and "Edit Post" (web version of the Post tab of app/create-post.tsx and app/edit-post/[id].tsx).
export function PostForm({ mode, postId }: { mode: "create" | "edit"; postId?: string }) {
  const f = usePostForm(mode, postId);
  const create = mode === "create";
  const count = f.content.length;

  let body;
  if (f.loadError) body = <SectionError message={f.loadError} onRetry={f.retry} />;
  else if (f.isLoading || !f.isBusiness) body = <SectionLoading label={create ? "Loading" : "Loading your post"} />;
  else {
    body = (
      <form
        method="post"
        noValidate
        onChange={f.clearSubmitError}
        onSubmit={(ev) => {
          ev.preventDefault();
          void f.save();
        }}
        className="flex flex-col gap-6"
      >
        {create ? (
          <ComposerTabs current="post" />
        ) : null}

        <section className={CARD} aria-labelledby="pf-type">
          <h2 id="pf-type" className={HEADING}>Post type</h2>
          <div role="radiogroup" aria-labelledby="pf-type" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {POST_TYPES.map((t) => {
              const Icon = TYPE_ICON[t.value];
              const selected = f.postType === t.value;
              return (
                <button key={t.value} type="button" role="radio" aria-checked={selected} onClick={() => f.setPostType(t.value)} className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-4 text-[15px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${selected ? "border-brand-dark bg-light-green text-brand-dark" : "border-hairline bg-white hover:bg-input-fill"}`}>
                  <Icon size={18} aria-hidden /> {t.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className={CARD} aria-labelledby="pf-text">
          <h2 id="pf-text" className={HEADING}>{create ? "What's happening with your business?" : "Your post"}</h2>
          <div className="flex flex-col gap-4">
            {!create ? (
              <div>
                <label htmlFor="pf-title" className="mb-1 block text-[13px] font-semibold">Title *</label>
                <input id="pf-title" value={f.title} onChange={(ev) => f.setTitle(ev.target.value)} maxLength={200} aria-invalid={f.errors.title ? true : undefined} className={`${INPUT} h-11`} />
                {f.errors.title ? <p role="alert" className="mt-1 text-[13px] text-destructive">{f.errors.title}</p> : null}
              </div>
            ) : null}
            <div>
              <label htmlFor="pf-content" className={create ? "sr-only" : "mb-1 block text-[13px] font-semibold"}>{create ? "Post text" : "Content *"}</label>
              <textarea
                id="pf-content"
                rows={create ? 6 : 8}
                value={f.content}
                onChange={(ev) => f.setContent(ev.target.value)}
                placeholder="What's happening with your business?"
                aria-invalid={f.errors.content ? true : undefined}
                className={`${INPUT} resize-y py-2.5`}
              />
              <div className="mt-1 flex items-start justify-between gap-3">
                {f.errors.content ? <p role="alert" className="text-[13px] text-destructive">{f.errors.content}</p> : <span />}
                <span className={`text-[12px] ${count > MAX_CHARS ? "font-semibold text-destructive" : "text-muted-foreground"}`}>{count}/{MAX_CHARS}</span>
              </div>
            </div>
          </div>
        </section>

        <section className={CARD} aria-labelledby="pf-media">
          <h2 id="pf-media" className={HEADING}>Photo or video</h2>
          <div role="tablist" aria-label="Photo or video" className="mb-4 flex gap-2">
            {([["photo", "Photo", ImagePlus], ["video", "Video", Film]] as const).map(([key, label, Icon]) => (
              <button key={key} type="button" role="tab" aria-selected={f.mediaTab === key} onClick={() => f.setMediaTab(key)} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-[14px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${f.mediaTab === key ? "bg-brand-dark text-white" : "bg-input-fill text-muted-foreground hover:bg-light-green/60"}`}>
                <Icon size={16} aria-hidden /> {label}
              </button>
            ))}
          </div>
          <p className="mb-4 text-[13px] text-muted-foreground">A post can have a photo or a video, not both. Choosing one replaces the other.</p>
          {f.mediaTab === "photo" ? <PhotoPicker imageUrl={f.imageUrl} onChoose={f.choosePhoto} /> : <VideoPicker f={f} />}
        </section>

        {f.submitError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{f.submitError}</p> : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link href={f.cancelHref} className="flex min-h-12 cursor-pointer items-center rounded-full px-6 text-[15px] font-semibold text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40">
            Cancel
          </Link>
          <button type="submit" disabled={f.saving} className="flex min-h-12 min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60">
            {f.saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
            {f.saving ? (create ? "Publishing…" : "Saving…") : f.saveLabel}
          </button>
        </div>
      </form>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link href={f.cancelHref} aria-label="Back" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">{create ? "Create Post" : "Edit Post"}</h1>
      </div>
      {body}
    </main>
  );
}
