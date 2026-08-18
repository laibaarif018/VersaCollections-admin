"use client";

import { useId, useRef, useState } from "react";
import { clientApi, ClientApiError } from "@/lib/client-api";
import { assetUrl } from "@/lib/assets";
import { ErrorNote } from "./ui";
import type { HeroSlideKind, ProductImage } from "@/types/api";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const VIDEO_ACCEPT = "video/mp4,video/webm";

/** What the uploader hands back. `kind` is only set when video is allowed. */
export interface UploadedMedia extends ProductImage {
  kind?: HeroSlideKind;
}

/**
 * What the file is for, which decides where the API files it. Product and
 * category uploads stage first — the thing they belong to may not exist yet —
 * while hero and editorial media go straight to their final folder.
 */
export type UploadPurpose = "product" | "category" | "hero" | "editorial";

/**
 * Drag-and-drop media picker. Files upload immediately — the API returns a
 * stored path, and the caller owns the resulting list, so a failed save never
 * leaves the form holding a half-uploaded file.
 *
 * The first item is the cover: the storefront grid and the cart line both
 * render `images[0]`, which is why reordering matters and is offered here.
 */
export function ImageUploader({
  value,
  onChange,
  max = 8,
  altFallback = "",
  allowVideo = false,
  purpose = "product",
}: {
  value: UploadedMedia[];
  onChange: (images: UploadedMedia[]) => void;
  /** 1 turns this into a single-image picker, used for collection heroes. */
  max?: number;
  /** Alt text applied to a new upload when none has been typed yet. */
  altFallback?: string;
  /** Decides the Cloudinary folder the API files the upload into. */
  purpose?: UploadPurpose;
  /**
   * Opt-in, so the product and collection pickers stay images-only. Video goes
   * to its own endpoint, which carries a much larger size cap.
   */
  allowVideo?: boolean;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const full = value.length >= max;

  async function ingest(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);

    const room = max - value.length;
    if (room <= 0) {
      setError(`That is the limit of ${max} image${max === 1 ? "" : "s"}.`);
      return;
    }

    const chosen = Array.from(files).slice(0, room);
    setBusy(true);
    try {
      const uploaded: UploadedMedia[] = [];
      for (const file of chosen) {
        // Routed by the mime the browser reports, and `kind` is recorded from
        // that same fact rather than re-sniffed from the URL later.
        const isVideo = allowVideo && file.type.startsWith("video/");
        const { url, publicId } = await clientApi.upload<{ url: string; publicId: string }>(
          isVideo ? "/uploads/video" : "/uploads/image",
          file,
          { purpose },
        );
        uploaded.push({
          url,
          // Carried through the form and saved: the API needs it to move or
          // delete the asset later, and it cannot be recovered from the URL.
          publicId,
          alt: altFallback,
          ...(allowVideo ? { kind: (isVideo ? "video" : "image") as HeroSlideKind } : {}),
        });
      }
      onChange([...value, ...uploaded]);
      if (chosen.length < files.length) {
        setError(`Only ${chosen.length} of ${files.length} added — the limit is ${max}.`);
      }
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not upload that image.");
    } finally {
      setBusy(false);
      // Lets the same file be re-picked after a removal.
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  }

  function remove(index: number) {
    // The file is left on disk on purpose: another product may already point at
    // it, and an orphaned image is cheaper than a broken one.
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!full) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!full) void ingest(event.dataTransfer.files);
        }}
        className={[
          "border border-dashed px-6 py-8 text-center transition-colors",
          dragging ? "border-gold bg-gold/6" : "border-black/15",
          full ? "opacity-50" : "",
        ].join(" ")}
      >
        <p className="text-[0.88rem] text-stone">
          {busy
            ? "Uploading…"
            : full
              ? `Limit of ${max} reached`
              : `Drag ${allowVideo ? "images or video" : "images"} here`}
        </p>
        {!full && (
          <label
            htmlFor={inputId}
            className="mt-3 inline-flex min-h-11 cursor-pointer items-center border border-black/12 px-5 text-[0.72rem] uppercase tracking-[0.18em] text-ink transition-colors hover:border-gold hover:text-gold-deep"
          >
            Choose file{max === 1 ? "" : "s"}
          </label>
        )}
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={allowVideo ? `${IMAGE_ACCEPT},${VIDEO_ACCEPT}` : IMAGE_ACCEPT}
          multiple={max > 1}
          disabled={busy || full}
          onChange={(event) => void ingest(event.target.files)}
          className="sr-only"
        />
        <p className="mt-3 text-[0.75rem] text-ash">
          JPEG, PNG, WebP or AVIF, up to 5 MB each.
          {allowVideo && " MP4 or WebM up to 50 MB — keep it short, every visitor downloads it."}
        </p>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      {value.length > 0 && (
        <ul className="space-y-3">
          {value.map((image, index) => (
            <li key={`${image.url}-${index}`} className="flex gap-4 border border-black/10 p-3">
              {image.kind === "video" ? (
                // Muted and unlooped: this is a still-ish preview, not playback.
                <video
                  src={assetUrl(image.url)}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-20 w-16 shrink-0 bg-black object-cover"
                />
              ) : (
                <>
                  {/* Plain <img>: these are arbitrary admin uploads on a host the
                      optimiser is not configured for, and this is a preview. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetUrl(image.url)} alt="" className="h-20 w-16 shrink-0 object-cover" />
                </>
              )}

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  {index === 0 && (
                    <span className="border border-gold/50 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.16em] text-gold">
                      {allowVideo ? "First" : "Cover"}
                    </span>
                  )}
                  {image.kind === "video" && (
                    <span className="border border-black/12 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.16em] text-stone">
                      Video
                    </span>
                  )}
                  <span className="truncate text-[0.75rem] text-ash">{image.url}</span>
                </div>

                <input
                  className="field"
                  placeholder="Alt text — describe it for anyone who cannot see it"
                  value={image.alt}
                  onChange={(event) => {
                    const next = [...value];
                    next[index] = { ...next[index], alt: event.target.value };
                    onChange(next);
                  }}
                />
              </div>

              <div className="flex shrink-0 flex-col justify-between text-right">
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="text-[0.68rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
                >
                  Remove
                </button>
                {max > 1 && (
                  <span className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => move(index, index - 1)}
                      disabled={index === 0}
                      aria-label={`Move image ${index + 1} earlier`}
                      className="text-[0.68rem] uppercase tracking-[0.16em] text-ash hover:text-ink disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, index + 1)}
                      disabled={index === value.length - 1}
                      aria-label={`Move image ${index + 1} later`}
                      className="text-[0.68rem] uppercase tracking-[0.16em] text-ash hover:text-ink disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
