"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, ErrorNote, Field, Panel } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";
import type { Category, Product, ProductStatus } from "@/types/api";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Errors = Partial<Record<"name" | "slug" | "description" | "price" | "category", string>>;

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
  categories: Category[];
  product?: Product;
}) {
  const router = useRouter();
  const editing = Boolean(product);

  const [form, setForm] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    story: product?.story ?? "",
    // Prices are cents in the API; the form works in whole currency units.
    price: product ? String(product.price / 100) : "",
    compareAtPrice: product?.compareAtPrice ? String(product.compareAtPrice / 100) : "",
    category: product?.category?.id ?? categories[0]?.id ?? "",
    line: product?.line ?? "",
    materials: product?.materials.join(", ") ?? "",
    sizes: product?.sizes.join(", ") ?? "",
    stock: product ? String(product.stock) : "0",
    imageUrl: product?.images[0]?.url ?? "",
    imageAlt: product?.images[0]?.alt ?? "",
    tags: product?.tags.join(", ") ?? "",
    status: (product?.status ?? "draft") as ProductStatus,
    isFeatured: product?.isFeatured ?? false,
    isExclusive: product?.isExclusive ?? false,
    membershipOnly: product?.membershipOnly ?? false,
  });

  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  function validate(): Errors {
    const next: Errors = {};
    if (form.name.trim().length < 2) next.name = "Give the piece a name.";
    if (!SLUG_PATTERN.test(form.slug)) next.slug = "Lowercase words separated by hyphens, e.g. nocturne-tote.";
    if (form.description.trim().length < 10) next.description = "At least 10 characters.";
    if (!/^\d+(\.\d{1,2})?$/.test(form.price)) next.price = "A price like 2890 or 2890.00.";
    if (!form.category) next.category = "Choose a collection.";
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
      stock: parseInt(form.stock || "0", 10),
      images: form.imageUrl
        ? [{ url: form.imageUrl.trim(), alt: form.imageAlt.trim() || form.name.trim() }]
        : [],
      tags: csv(form.tags),
      status: form.status,
      isFeatured: form.isFeatured,
      isExclusive: form.isExclusive,
      membershipOnly: form.membershipOnly,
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
            <input id="p-slug" className="field" value={form.slug} onChange={(e) => set("slug", e.target.value)} />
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

          <Field id="p-story" label="Story" hint="Long-form provenance copy shown on the product page.">
            <textarea
              id="p-story"
              rows={6}
              className="field resize-none"
              value={form.story}
              onChange={(e) => set("story", e.target.value)}
            />
          </Field>
        </Panel>

        <Panel className="space-y-6 px-6 py-7">
          <h2 className="text-xl text-ink">Artwork</h2>
          <Field id="p-image" label="Image path" hint="A file in the storefront's /public, e.g. /images/product-nocturne-tote.svg">
            <input id="p-image" className="field" value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} />
          </Field>
          <Field id="p-alt" label="Alt text" hint="Describe the image for anyone who cannot see it.">
            <input id="p-alt" className="field" value={form.imageAlt} onChange={(e) => set("imageAlt", e.target.value)} />
          </Field>
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel className="space-y-6 px-6 py-7">
          <h2 className="text-xl text-ink">Commerce</h2>

          <Field id="p-price" label="Price" error={errors.price} hint="In whole currency units — stored as cents.">
            <input id="p-price" inputMode="decimal" className="field" value={form.price} onChange={(e) => set("price", e.target.value)} />
          </Field>

          <Field id="p-compare" label="Was-price (optional)">
            <input id="p-compare" inputMode="decimal" className="field" value={form.compareAtPrice} onChange={(e) => set("compareAtPrice", e.target.value)} />
          </Field>

          <Field id="p-stock" label="Stock">
            <input id="p-stock" inputMode="numeric" className="field" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
          </Field>

          <Field id="p-cat" label="Collection" error={errors.category}>
            <select id="p-cat" className="field" value={form.category} onChange={(e) => set("category", e.target.value)}>
              {categories.length === 0 && <option value="">No collections yet</option>}
              {categories.map((category) => (
                <option key={category.id} value={category.id} className="bg-surface">
                  {category.name}
                </option>
              ))}
            </select>
          </Field>

          <Field id="p-line" label="Editorial line" hint="e.g. Nocturne, Meridian, Solstice.">
            <input id="p-line" className="field" value={form.line} onChange={(e) => set("line", e.target.value)} />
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

          <Field id="p-materials" label="Materials" hint="Comma separated.">
            <input id="p-materials" className="field" value={form.materials} onChange={(e) => set("materials", e.target.value)} />
          </Field>

          <Field id="p-sizes" label="Sizes" hint="Comma separated. Leave empty for one-size pieces.">
            <input id="p-sizes" className="field" value={form.sizes} onChange={(e) => set("sizes", e.target.value)} />
          </Field>

          <Field id="p-tags" label="Tags" hint="Comma separated.">
            <input id="p-tags" className="field" value={form.tags} onChange={(e) => set("tags", e.target.value)} />
          </Field>

          <div className="space-y-3 pt-2">
            <Toggle label="Featured on the landing page" checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} />
            <Toggle label="Exclusive" checked={form.isExclusive} onChange={(v) => set("isExclusive", v)} />
            <Toggle label="Members only" checked={form.membershipOnly} onChange={(v) => set("membershipOnly", v)} />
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
