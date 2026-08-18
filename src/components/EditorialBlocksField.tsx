"use client";

import { Button, Field, Panel } from "./ui";
import { ImageUploader } from "./ImageUploader";
import { assetUrl } from "@/lib/assets";
import type { EditorialBlock, EditorialLayout } from "@/types/api";

const LAYOUTS: { value: EditorialLayout; label: string; note: string }[] = [
  {
    value: "full-bleed",
    label: "Full-width band",
    note: "A wide photograph with the words laid over it. No body text.",
  },
  { value: "image-left", label: "Image left, text right", note: "" },
  { value: "image-right", label: "Image right, text left", note: "" },
];

const BLANK: EditorialBlock = {
  layout: "image-left",
  imageUrl: "",
  imagePublicId: "",
  imageAlt: "",
  eyebrow: "",
  heading: "",
  body: "",
  linkLabel: "The collections",
  linkHref: "/collections",
};

const MAX = 3;

/**
 * The three photographic bands between the product rails on the home page.
 *
 * They occupy fixed slots in the page, so this is an ordered list rather than
 * a free-form builder — reordering here reorders them down the page. Leaving
 * the list empty restores the built-in ones.
 */
export function EditorialBlocksField({
  value,
  onChange,
}: {
  value: EditorialBlock[];
  onChange: (blocks: EditorialBlock[]) => void;
}) {
  const patch = (index: number, changes: Partial<EditorialBlock>) =>
    onChange(value.map((block, i) => (i === index ? { ...block, ...changes } : block)));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-5">
      {value.length === 0 && (
        <p className="border border-dashed border-black/15 px-6 py-8 text-center text-[0.85rem] text-ash">
          No sections — the home page is showing its three built-in ones. Add a section to take
          them over.
        </p>
      )}

      {value.map((block, index) => (
        <Panel key={index} className="space-y-5 px-5 py-6">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Section {index + 1}</p>
            <span className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => move(index, index - 1)}
                disabled={index === 0}
                aria-label={`Move section ${index + 1} up`}
                className="text-[0.68rem] uppercase tracking-[0.16em] text-ash hover:text-ink disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(index, index + 1)}
                disabled={index === value.length - 1}
                aria-label={`Move section ${index + 1} down`}
                className="text-[0.68rem] uppercase tracking-[0.16em] text-ash hover:text-ink disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className="text-[0.68rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
              >
                Remove
              </button>
            </span>
          </div>

          <Field
            id={`ed-layout-${index}`}
            label="Layout"
            hint={LAYOUTS.find((l) => l.value === block.layout)?.note || undefined}
          >
            <select
              id={`ed-layout-${index}`}
              className="field"
              value={block.layout}
              onChange={(e) => patch(index, { layout: e.target.value as EditorialLayout })}
            >
              {LAYOUTS.map((layout) => (
                <option key={layout.value} value={layout.value} className="bg-surface">
                  {layout.label}
                </option>
              ))}
            </select>
          </Field>

          <div>
            <p className="eyebrow mb-2.5">Photograph</p>
            <ImageUploader
              value={
                block.imageUrl
                  ? [
                      {
                        url: block.imageUrl,
                        alt: block.imageAlt,
                        publicId: block.imagePublicId ?? "",
                      },
                    ]
                  : []
              }
              onChange={(next) =>
                patch(index, {
                  imageUrl: next[0]?.url ?? "",
                  imagePublicId: next[0]?.publicId ?? "",
                  imageAlt: next[0]?.alt ?? "",
                })
              }
              max={1}
              purpose="editorial"
              altFallback={block.heading}
            />
            {!block.imageUrl && (
              <p className="mt-2 text-[0.78rem] text-warn">
                Without a photograph this section is skipped on the home page.
              </p>
            )}
          </div>

          <Field id={`ed-eyebrow-${index}`} label="Small line above the heading">
            <input
              id={`ed-eyebrow-${index}`}
              className="field"
              placeholder="The cloth"
              value={block.eyebrow}
              onChange={(e) => patch(index, { eyebrow: e.target.value })}
            />
          </Field>

          <Field id={`ed-heading-${index}`} label="Heading">
            <input
              id={`ed-heading-${index}`}
              className="field"
              value={block.heading}
              onChange={(e) => patch(index, { heading: e.target.value })}
            />
          </Field>

          {block.layout !== "full-bleed" && (
            <Field id={`ed-body-${index}`} label="Body text">
              <textarea
                id={`ed-body-${index}`}
                rows={4}
                className="field resize-none"
                value={block.body}
                onChange={(e) => patch(index, { body: e.target.value })}
              />
            </Field>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id={`ed-label-${index}`} label="Link text">
              <input
                id={`ed-label-${index}`}
                className="field"
                value={block.linkLabel}
                onChange={(e) => patch(index, { linkLabel: e.target.value })}
              />
            </Field>
            <Field
              id={`ed-href-${index}`}
              label="Link goes to"
              hint="A path like /collections or /collections/women. Leave blank for no link."
            >
              <input
                id={`ed-href-${index}`}
                className="field"
                placeholder="/collections"
                value={block.linkHref}
                onChange={(e) => patch(index, { linkHref: e.target.value })}
              />
            </Field>
          </div>

          {block.imageUrl && (
            <div>
              <p className="eyebrow mb-2.5">Roughly how it will look</p>
              <BlockPreview block={block} />
            </div>
          )}
        </Panel>
      ))}

      {value.length < MAX && (
        <Button type="button" variant="secondary" onClick={() => onChange([...value, { ...BLANK }])}>
          Add a section
        </Button>
      )}
    </div>
  );
}

/** Approximate, not a rendering — enough to check the crop and the contrast. */
function BlockPreview({ block }: { block: EditorialBlock }) {
  if (block.layout === "full-bleed") {
    return (
      <div className="relative h-32 overflow-hidden border border-black/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetUrl(block.imageUrl)} alt="" className="h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-black/28" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <p className="text-[0.55rem] uppercase tracking-[0.16em]">{block.eyebrow}</p>
          <p className="mt-1 text-base uppercase leading-tight">{block.heading}</p>
        </div>
      </div>
    );
  }

  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={assetUrl(block.imageUrl)} alt="" className="h-32 w-full object-cover" />
  );
  const copy = (
    <div className="flex h-32 flex-col justify-center px-4">
      <p className="text-[0.55rem] uppercase tracking-[0.16em] text-ash">{block.eyebrow}</p>
      <p className="mt-1 text-sm uppercase leading-tight text-ink">{block.heading}</p>
      <p className="mt-1 line-clamp-2 text-[0.72rem] text-stone">{block.body}</p>
    </div>
  );

  return (
    <div className="grid grid-cols-2 border border-black/10">
      {block.layout === "image-right" ? (
        <>
          {copy}
          {image}
        </>
      ) : (
        <>
          {image}
          {copy}
        </>
      )}
    </div>
  );
}
