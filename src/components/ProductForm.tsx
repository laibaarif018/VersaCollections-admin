"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, ErrorNote, Field, Panel } from "./ui";
import { ImageUploader } from "./ImageUploader";
import { clientApi, ClientApiError } from "@/lib/client-api";
import type {
  CategoryNode,
  Product,
  ProductColor,
  ProductImage,
  ProductStatus,
  SizeChartRow,
  StitchType,
} from "@/types/api";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

const STITCH_TYPES: { value: StitchType; label: string }[] = [
  { value: "not-applicable", label: "Not applicable" },
  { value: "stitched", label: "Stitched — ready to wear" },
  { value: "semi-stitched", label: "Semi-stitched" },
  { value: "unstitched", label: "Unstitched — sold by the suit" },
];

const BLANK_SIZE_ROW: SizeChartRow = { size: "", chest: "", waist: "", length: "", sleeve: "" };

type Errors = Partial<
  Record<"name" | "slug" | "description" | "price" | "category" | "colors" | "sizeChart", string>
>;

function toSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProductForm({
  categories,
  product,
}: {
  /** The full tree, so the collection picker can group subcategories. */
  categories: CategoryNode[];
  product?: Product;
}) {
  const router = useRouter();
  const editing = Boolean(product);

  const [form, setForm] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    story: product?.story ?? "",
    // Prices are paisa in the API; the form works in whole rupees.
    price: product ? String(product.price / 100) : "",
    compareAtPrice: product?.compareAtPrice ? String(product.compareAtPrice / 100) : "",
    category: product?.category?.id ?? categories[0]?.id ?? "",
    line: product?.line ?? "",
    materials: product?.materials.join(", ") ?? "",
    sizes: product?.sizes.join(", ") ?? "",
    fabric: product?.fabric ?? "",
    stitchType: (product?.stitchType ?? "not-applicable") as StitchType,
    stock: product ? String(product.stock) : "0",
    tags: product?.tags.join(", ") ?? "",
    status: (product?.status ?? "draft") as ProductStatus,
    isFeatured: product?.isFeatured ?? false,
    isExclusive: product?.isExclusive ?? false,
  });

  // Repeating groups are held outside `form` — they are arrays, not strings.
  const [images, setImages] = useState<ProductImage[]>(product?.images ?? []);
  const [colors, setColors] = useState<ProductColor[]>(product?.colors ?? []);
  const [sizeChart, setSizeChart] = useState<SizeChartRow[]>(product?.sizeChart ?? []);

  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  function validate(): Errors {
    const next: Errors = {};
    if (form.name.trim().length < 2) next.name = "Give the piece a name.";
    if (!SLUG_PATTERN.test(form.slug))
      next.slug = "Lowercase words separated by hyphens, e.g. sahar-embroidered-lawn.";
    if (form.description.trim().length < 10) next.description = "At least 10 characters.";
    if (!/^\d+(\.\d{1,2})?$/.test(form.price)) next.price = "A price in rupees, like 4500 or 4500.00.";
    if (!form.category) next.category = "Choose a collection.";

    const filledColors = colors.filter((c) => c.name.trim() || c.hex);
    if (filledColors.some((c) => !c.name.trim() || !HEX_PATTERN.test(c.hex))) {
      next.colors = "Every colour needs a name and a swatch.";
    }
    if (sizeChart.some((row) => !row.size.trim())) {
      next.sizeChart = "Every size-chart row needs a size label.";
    }
    return next;
  }

  const csv = (value: string) =>
    value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      name: form.name.trim(),
      slug: form.slug,
      description: form.description.trim(),
      story: form.story.trim() || undefined,
      price: Math.round(parseFloat(form.price) * 100),
      compareAtPrice: form.compareAtPrice ? Math.round(parseFloat(form.compareAtPrice) * 100) : null,
      category: form.category,
      line: form.line.trim() || undefined,
      materials: csv(form.materials),
      sizes: csv(form.sizes),
      colors: colors
        .filter((c) => c.name.trim())
        .map((c) => ({ name: c.name.trim(), hex: c.hex.toLowerCase() })),
      fabric: form.fabric.trim(),
      stitchType: form.stitchType,
      sizeChart: sizeChart.filter((row) => row.size.trim()),
      stock: parseInt(form.stock || "0", 10),
      images: images.map((image) => ({
        url: image.url,
        alt: image.alt.trim() || form.name.trim(),
        publicId: image.publicId,
      })),
      tags: csv(form.tags),
      status: form.status,
      isFeatured: form.isFeatured,
      isExclusive: form.isExclusive,
    };

    setSaving(true);
    try {
      if (editing && product) {
        await clientApi.patch(`/products/${product.id}`, payload);
      } else {
        await clientApi.post("/products", payload);
      }
      router.push("/products");
      router.refresh();
    } catch (error) {
      setFormError(error instanceof ClientApiError ? error.message : "Could not save the product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-6">
        <Panel className="space-y-6 px-6 py-7">
          <h2 className="text-xl text-ink">Details</h2>

          <Field id="p-name" label="Name" error={errors.name}>
            <input
              id="p-name"
              className="field"
              value={form.name}
              onChange={(e) => {
                set("name", e.target.value);
                // Only auto-derive the slug while creating — changing a live
                // slug silently would break existing storefront links.
                if (!editing) set("slug", toSlug(e.target.value));
              }}
            />
          </Field>

          <Field id="p-slug" label="Slug" error={errors.slug} hint="Used in the storefront URL.">
            <input
              id="p-slug"
              className="field"
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
            />
          </Field>

          <Field id="p-desc" label="Description" error={errors.description}>
            <textarea
              id="p-desc"
              rows={4}
              className="field resize-none"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>

          <Field id="p-story" label="Story" hint="Long-form copy shown on the product page.">
            <textarea
              id="p-story"
              rows={6}
              className="field resize-none"
              value={form.story}
              onChange={(e) => set("story", e.target.value)}
            />
          </Field>
        </Panel>

        <Panel className="space-y-5 px-6 py-7">
          <div>
            <h2 className="text-xl text-ink">Photographs</h2>
            <p className="mt-2 text-[0.82rem] text-ash">
              The first image is the cover — it is what the storefront grid and the bag show.
            </p>
          </div>
          <ImageUploader value={images} onChange={setImages} max={8} altFallback={form.name.trim()} />
        </Panel>

        <Panel className="space-y-5 px-6 py-7">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl text-ink">Colours</h2>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setColors([...colors, { name: "", hex: "#cccccc" }])}
            >
              Add colour
            </Button>
          </div>

          {colors.length === 0 ? (
            <p className="text-[0.85rem] text-ash">No colourways — the piece comes one way only.</p>
          ) : (
            <ul className="space-y-3">
              {colors.map((color, index) => (
                <li key={index} className="flex items-center gap-3">
                  <input
                    type="color"
                    aria-label={`Swatch for colour ${index + 1}`}
                    value={HEX_PATTERN.test(color.hex) ? color.hex : "#cccccc"}
                    onChange={(e) => {
                      const next = [...colors];
                      next[index] = { ...next[index], hex: e.target.value };
                      setColors(next);
                    }}
                    className="h-11 w-14 shrink-0 cursor-pointer border border-black/12 bg-transparent p-1"
                  />
                  <input
                    className="field"
                    placeholder="Colour name, e.g. Ivory"
                    aria-label={`Name for colour ${index + 1}`}
                    value={color.name}
                    onChange={(e) => {
                      const next = [...colors];
                      next[index] = { ...next[index], name: e.target.value };
                      setColors(next);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setColors(colors.filter((_, i) => i !== index))}
                    className="shrink-0 text-[0.68rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          {errors.colors && <p className="text-[0.8rem] text-danger">{errors.colors}</p>}
        </Panel>

        <Panel className="space-y-5 px-6 py-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl text-ink">Size guide</h2>
              <p className="mt-2 text-[0.82rem] text-ash">
                Shown as a table on the product page. Leave a measurement blank to hide it.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSizeChart([...sizeChart, { ...BLANK_SIZE_ROW }])}
            >
              Add row
            </Button>
          </div>

          {sizeChart.length === 0 ? (
            <p className="text-[0.85rem] text-ash">No size guide for this piece.</p>
          ) : (
            <div className="table-scroll">
              <table className="w-full min-w-[34rem] text-left text-[0.85rem]">
                <thead>
                  <tr className="border-b border-line">
                    {["Size", "Chest", "Waist", "Length", "Sleeve", ""].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-2 py-3 text-[0.62rem] font-normal uppercase tracking-[0.18em] text-ash"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizeChart.map((row, index) => (
                    <tr key={index} className="border-b border-line last:border-0">
                      {(["size", "chest", "waist", "length", "sleeve"] as const).map((key) => (
                        <td key={key} className="px-2 py-2">
                          <input
                            className="field"
                            aria-label={`${key} for row ${index + 1}`}
                            placeholder={key === "size" ? "M" : "38 in"}
                            value={row[key]}
                            onChange={(e) => {
                              const next = [...sizeChart];
                              next[index] = { ...next[index], [key]: e.target.value };
                              setSizeChart(next);
                            }}
                          />
                        </td>
                      ))}
                      <td className="px-2 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setSizeChart(sizeChart.filter((_, i) => i !== index))}
                          className="text-[0.68rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {errors.sizeChart && <p className="text-[0.8rem] text-danger">{errors.sizeChart}</p>}
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel className="space-y-6 px-6 py-7">
          <h2 className="text-xl text-ink">Commerce</h2>

          <Field id="p-price" label="Price" error={errors.price} hint="In rupees — stored as paisa.">
            <input
              id="p-price"
              inputMode="decimal"
              className="field"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </Field>

          <Field id="p-compare" label="Was-price (optional)">
            <input
              id="p-compare"
              inputMode="decimal"
              className="field"
              value={form.compareAtPrice}
              onChange={(e) => set("compareAtPrice", e.target.value)}
            />
          </Field>

          <Field id="p-stock" label="Stock">
            <input
              id="p-stock"
              inputMode="numeric"
              className="field"
              value={form.stock}
              onChange={(e) => set("stock", e.target.value)}
            />
          </Field>

          <Field
            id="p-cat"
            label="Collection"
            error={errors.category}
            hint="Filing a piece under a top-level collection still shows it on that collection's page."
          >
            <select
              id="p-cat"
              className="field"
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
            >
              {categories.length === 0 && <option value="">No collections yet</option>}
              {categories.map((parent) => (
                <optgroup key={parent.id} label={parent.name}>
                  <option value={parent.id} className="bg-surface">
                    {parent.name} — all
                  </option>
                  {parent.children.map((child) => (
                    <option key={child.id} value={child.id} className="bg-surface">
                      {child.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>

          <Field id="p-status" label="Status">
            <select
              id="p-status"
              className="field"
              value={form.status}
              onChange={(e) => set("status", e.target.value as ProductStatus)}
            >
              <option value="draft" className="bg-surface">draft</option>
              <option value="published" className="bg-surface">published</option>
              <option value="archived" className="bg-surface">archived</option>
            </select>
          </Field>
        </Panel>

        <Panel className="space-y-6 px-6 py-7">
          <h2 className="text-xl text-ink">Attributes</h2>

          <Field id="p-fabric" label="Fabric" hint="e.g. Lawn, Chiffon, Khaddar, Organza.">
            <input
              id="p-fabric"
              className="field"
              value={form.fabric}
              onChange={(e) => set("fabric", e.target.value)}
            />
          </Field>

          <Field id="p-stitch" label="Stitch type">
            <select
              id="p-stitch"
              className="field"
              value={form.stitchType}
              onChange={(e) => set("stitchType", e.target.value as StitchType)}
            >
              {STITCH_TYPES.map((option) => (
                <option key={option.value} value={option.value} className="bg-surface">
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <Field id="p-sizes" label="Sizes" hint="Comma separated. Leave empty for unstitched or one-size pieces.">
            <input
              id="p-sizes"
              className="field"
              value={form.sizes}
              onChange={(e) => set("sizes", e.target.value)}
            />
          </Field>

          <Field id="p-materials" label="Materials" hint="Comma separated.">
            <input
              id="p-materials"
              className="field"
              value={form.materials}
              onChange={(e) => set("materials", e.target.value)}
            />
          </Field>

          <Field id="p-line" label="Collection line" hint="The seasonal name, e.g. Sahar, Mehr, Zarin.">
            <input
              id="p-line"
              className="field"
              value={form.line}
              onChange={(e) => set("line", e.target.value)}
            />
          </Field>

          <Field id="p-tags" label="Tags" hint="Comma separated.">
            <input
              id="p-tags"
              className="field"
              value={form.tags}
              onChange={(e) => set("tags", e.target.value)}
            />
          </Field>

          <div className="space-y-3 pt-2">
            <Toggle label="Featured on the landing page" checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} />
            <Toggle label="Exclusive" checked={form.isExclusive} onChange={(v) => set("isExclusive", v)} />
          </div>
        </Panel>

        {formError && <ErrorNote>{formError}</ErrorNote>}

        <div className="flex gap-3">
          <Button type="submit" disabled={saving} className="flex-1">
            {saving ? "Saving…" : editing ? "Save changes" : "Create product"}
          </Button>
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center border border-black/12 px-5 text-[0.72rem] uppercase tracking-[0.18em] text-ink transition-colors hover:border-gold hover:text-gold-deep"
          >
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.88rem] text-stone">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[#a16207]"
      />
      {label}
    </label>
  );
}
