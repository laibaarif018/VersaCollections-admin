"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorNote, Field, Panel, Td, Th } from "./ui";
import { clientApi, ClientApiError } from "@/lib/client-api";
import type { Category } from "@/types/api";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [heroImage, setHeroImage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) return setFieldError("Give the collection a name.");
    if (!SLUG_PATTERN.test(slug)) return setFieldError("Lowercase words separated by hyphens.");
    setFieldError(null);

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug,
        description: description.trim(),
        heroImage: heroImage.trim(),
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
    setName("");
    setSlug("");
    setDescription("");
    setHeroImage("");
    setFieldError(null);
  }

  function startEdit(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description);
    setHeroImage(category.heroImage);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <Panel className="table-scroll h-fit">
        {categories.length === 0 ? (
          <p className="px-6 py-14 text-center text-muted">No collections yet.</p>
        ) : (
          <table className="w-full min-w-[36rem] text-left text-[0.9rem]">
            <thead>
              <tr className="border-b border-white/10">
                <Th>Name</Th>
                <Th>Slug</Th>
                <Th>Order</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id} className="border-b border-white/6 last:border-0">
                  <Td>
                    <span className="text-bone">{category.name}</span>
                    <p className="mt-1 max-w-md text-[0.8rem] text-ash">{category.description}</p>
                  </Td>
                  <Td className="text-muted">{category.slug}</Td>
                  <Td className="text-muted">{category.sortOrder}</Td>
                  <Td className="text-right">
                    <button
                      type="button"
                      onClick={() => startEdit(category)}
                      className="text-[0.7rem] uppercase tracking-[0.16em] text-gold-light hover:text-bone"
                    >
                      Edit
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel className="h-fit px-6 py-7">
        <h2 className="text-xl text-bone">{editingId ? "Edit collection" : "New collection"}</h2>

        <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
          <Field id="c-name" label="Name" error={fieldError ?? undefined}>
            <input
              id="c-name"
              className="field"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingId) setSlug(toSlug(e.target.value));
              }}
            />
          </Field>

          <Field id="c-slug" label="Slug">
            <input id="c-slug" className="field" value={slug} onChange={(e) => setSlug(e.target.value)} />
          </Field>

          <Field id="c-desc" label="Description">
            <textarea
              id="c-desc"
              rows={3}
              className="field resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>

          <Field id="c-hero" label="Hero image path">
            <input id="c-hero" className="field" value={heroImage} onChange={(e) => setHeroImage(e.target.value)} />
          </Field>

          {error && <ErrorNote>{error}</ErrorNote>}

          <div className="flex gap-3 pt-1">
            <Button type="submit" disabled={saving} className="flex-1">
              {saving ? "Saving…" : editingId ? "Save" : "Create"}
            </Button>
            {editingId && (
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
