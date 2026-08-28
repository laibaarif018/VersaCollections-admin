"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorNote, Field, Panel, Td, Th } from "./ui";
import { ImageUploader } from "./ImageUploader";
import { clientApi, ClientApiError } from "@/lib/client-api";
import type { Category, CategoryNode, ProductImage } from "@/types/api";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const BLANK = {
  name: "",
  slug: "",
  description: "",
  sortOrder: "0",
  /** "" means top level; otherwise the parent collection's id. */
  parent: "",
  isActive: true,
};

/**
 * Collections and their subcategories, managed in one screen: the tree on the
 * left, a single form on the right that serves create, create-under-a-parent
 * and edit. Collections nest exactly two deep, so a subcategory can only ever
 * be moved between top-level parents — never under another subcategory.
 */
export function CategoryManager({ tree }: { tree: CategoryNode[] }) {
  const router = useRouter();

  const [form, setForm] = useState(BLANK);
  const [hero, setHero] = useState<ProductImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // A collection being edited cannot be offered as its own parent, and a
  // collection that already has subcategories cannot be nested at all.
  const editingNode = editingId ? tree.find((node) => node.id === editingId) : undefined;
  const hasChildren = (editingNode?.children.length ?? 0) > 0;
  const parentOptions = tree.filter((node) => node.id !== editingId);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (form.name.trim().length < 2) return setFieldError("Give the collection a name.");
    if (!SLUG_PATTERN.test(form.slug)) return setFieldError("Lowercase words separated by hyphens.");
    setFieldError(null);

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug,
        description: form.description.trim(),
        heroImage: hero[0]?.url ?? "",
        heroImagePublicId: hero[0]?.publicId ?? "",
        sortOrder: parseInt(form.sortOrder || "0", 10),
        parent: form.parent || null,
        isActive: form.isActive,
      };
      if (editingId) {
        await clientApi.patch(`/categories/${editingId}`, payload);
      } else {
        await clientApi.post("/categories", payload);
      }
      reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Could not save the collection.");
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setEditingId(null);
    setForm(BLANK);
    setHero([]);
    setFieldError(null);
  }

  function startEdit(category: Category) {
    setEditingId(category.id);
    setError(null);
    setFieldError(null);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description,
      sortOrder: String(category.sortOrder),
      parent: category.parent ?? "",
      isActive: category.isActive,
    });
    // Carry the public id through: saving an edit that never touched the image
    // must not blank it, or the asset is orphaned and can never be re-filed.
    setHero(
      category.heroImage
        ? [
            {
              url: category.heroImage,
              alt: category.name,
              publicId: category.heroImagePublicId ?? "",
            },
          ]
        : [],
    );
  }

  /** "New subcategory" from a parent row — a blank form with the parent fixed. */
  function startChildOf(parent: CategoryNode) {
    reset();
    setForm({ ...BLANK, parent: parent.id });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <Panel className="table-scroll h-fit">
        {tree.length === 0 ? (
          <p className="px-6 py-14 text-center text-stone">
            No collections yet. Create one — Women, Men, Kids — then add subcategories beneath it.
          </p>
        ) : (
          <table className="w-full min-w-[40rem] text-left text-[0.9rem]">
            <thead>
              <tr className="border-b border-line">
                <Th>Name</Th>
                <Th>Slug</Th>
                <Th>Order</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {tree.map((parent) => (
                <Rows
                  key={parent.id}
                  parent={parent}
                  editingId={editingId}
                  onEdit={startEdit}
                  onAddChild={startChildOf}
                />
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel className="h-fit px-6 py-7">
        <h2 className="text-xl text-ink">
          {editingId ? "Edit collection" : form.parent ? "New subcategory" : "New collection"}
        </h2>

        <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
          <Field id="c-name" label="Name" error={fieldError ?? undefined}>
            <input
              id="c-name"
              className="field"
              value={form.name}
              onChange={(e) => {
                set("name", e.target.value);
                if (!editingId) set("slug", toSlug(e.target.value));
              }}
            />
          </Field>

          <Field id="c-slug" label="Slug" hint="Used in the storefront URL: /collections/<slug>">
            <input
              id="c-slug"
              className="field"
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
            />
          </Field>

          <Field
            id="c-parent"
            label="Sits under"
            hint={
              hasChildren
                ? "This collection has subcategories of its own, so it must stay top level."
                : "Leave as a top-level collection, or file it under one."
            }
          >
            <select
              id="c-parent"
              className="field"
              value={form.parent}
              disabled={hasChildren}
              onChange={(e) => set("parent", e.target.value)}
            >
              <option value="" className="bg-surface">
                — Top-level collection —
              </option>
              {parentOptions.map((node) => (
                <option key={node.id} value={node.id} className="bg-surface">
                  {node.name}
                </option>
              ))}
            </select>
          </Field>

          <Field id="c-desc" label="Description">
            <textarea
              id="c-desc"
              rows={3}
              className="field resize-none"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>

          <Field id="c-order" label="Sort order" hint="Lower numbers appear first in the storefront nav.">
            <input
              id="c-order"
              inputMode="numeric"
              className="field"
              value={form.sortOrder}
              onChange={(e) => set("sortOrder", e.target.value)}
            />
          </Field>

          <label htmlFor="c-active" className="flex items-center gap-2.5 text-[0.9rem] text-ink">
            <input
              id="c-active"
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
            />
            Active on storefront
          </label>
          <p className="-mt-3 text-[0.8rem] text-ash">
            Off hides this collection from the homepage, nav, footer and /collections — handy
            for prepping products before a launch. Admin screens still show it either way.
          </p>

          <div>
            <p className="eyebrow mb-2.5">Hero image</p>
            <ImageUploader
              value={hero}
              onChange={setHero}
              max={1}
              purpose="category"
              altFallback={form.name.trim()}
            />
          </div>

          {error && <ErrorNote>{error}</ErrorNote>}

          <div className="flex gap-3 pt-1">
            <Button type="submit" disabled={saving} className="flex-1">
              {saving ? "Saving…" : editingId ? "Save" : "Create"}
            </Button>
            {(editingId || form.parent) && (
              <Button type="button" variant="secondary" onClick={reset}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Panel>
    </div>
  );
}

function Rows({
  parent,
  editingId,
  onEdit,
  onAddChild,
}: {
  parent: CategoryNode;
  editingId: string | null;
  onEdit: (category: Category) => void;
  onAddChild: (parent: CategoryNode) => void;
}) {
  return (
    <>
      <Row category={parent} editingId={editingId} onEdit={onEdit}>
        <button
          type="button"
          onClick={() => onAddChild(parent)}
          className="text-[0.7rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-ink"
        >
          Add sub
        </button>
      </Row>
      {parent.children.map((child) => (
        <Row key={child.id} category={child} editingId={editingId} onEdit={onEdit} indented />
      ))}
    </>
  );
}

function Row({
  category,
  editingId,
  onEdit,
  indented = false,
  children,
}: {
  category: Category;
  editingId: string | null;
  onEdit: (category: Category) => void;
  indented?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <tr className="border-b border-line last:border-0">
      <Td>
        <span className={indented ? "flex items-center gap-2 pl-6" : "flex items-center gap-2"}>
          {indented && <span aria-hidden className="text-ash">└</span>}
          <span className={indented ? "text-stone" : "text-ink"}>{category.name}</span>
          {!category.isActive && (
            <span className="rounded-full border border-line px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.14em] text-ash">
              Hidden
            </span>
          )}
        </span>
        {category.description && (
          <p className={`mt-1 max-w-md text-[0.8rem] text-ash ${indented ? "pl-8" : ""}`}>
            {category.description}
          </p>
        )}
      </Td>
      <Td className="text-stone">{category.slug}</Td>
      <Td className="text-stone">{category.sortOrder}</Td>
      <Td className="text-right">
        <span className="flex items-center justify-end gap-4">
          {children}
          <button
            type="button"
            onClick={() => onEdit(category)}
            className="text-[0.7rem] uppercase tracking-[0.16em] text-gold hover:text-ink"
          >
            {editingId === category.id ? "Editing" : "Edit"}
          </button>
          <DeleteCategoryButton id={category.id} name={category.name} />
        </span>
      </Td>
    </tr>
  );
}

/**
 * Two-step inline delete, matching `DeleteProductButton`. The API refuses with
 * a 409 when the collection still holds products or subcategories; that message
 * is worth showing verbatim, so it replaces the control.
 */
function DeleteCategoryButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (error) {
    return (
      <button
        type="button"
        onClick={() => {
          setError(null);
          setConfirming(false);
        }}
        className="max-w-[16rem] text-left text-[0.7rem] leading-snug text-danger"
      >
        {error}
      </button>
    );
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-[0.7rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
      >
        Delete
        <span className="sr-only"> {name}</span>
      </button>
    );
  }

  return (
    <span className="flex items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await clientApi.delete(`/categories/${id}`);
            router.refresh();
          } catch (err) {
            setError(err instanceof ClientApiError ? err.message : "Delete failed");
          } finally {
            setBusy(false);
          }
        }}
        className="text-[0.7rem] uppercase tracking-[0.16em] text-danger disabled:opacity-50"
      >
        {busy ? "Deleting…" : "Confirm"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="text-[0.7rem] uppercase tracking-[0.16em] text-ash hover:text-ink"
      >
        Cancel
      </button>
    </span>
  );
}
