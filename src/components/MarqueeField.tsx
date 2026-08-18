"use client";

import { Button } from "./ui";

const MAX = 10;

/**
 * The scrolling band beneath the hero, edited as an ordered list of short
 * lines. Order is the order they scroll past, and clearing the list hides the
 * band from the home page altogether.
 */
export function MarqueeField({
  value,
  onChange,
}: {
  value: string[];
  onChange: (lines: string[]) => void;
}) {
  const patch = (index: number, line: string) =>
    onChange(value.map((existing, i) => (i === index ? line : existing)));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const shown = value.map((line) => line.trim()).filter(Boolean);

  return (
    <div className="space-y-4">
      {value.length === 0 ? (
        <p className="border border-dashed border-black/15 px-6 py-8 text-center text-[0.85rem] text-ash">
          No lines — the scrolling band is hidden on the home page.
        </p>
      ) : (
        <ul className="space-y-2">
          {value.map((line, index) => (
            <li key={index} className="flex items-center gap-2">
              <input
                className="field flex-1"
                aria-label={`Line ${index + 1}`}
                placeholder="A short line, a few words at most"
                value={line}
                onChange={(event) => patch(index, event.target.value)}
              />
              <button
                type="button"
                onClick={() => move(index, index - 1)}
                disabled={index === 0}
                aria-label={`Move line ${index + 1} earlier`}
                className="px-1 text-[0.7rem] text-ash hover:text-ink disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(index, index + 1)}
                disabled={index === value.length - 1}
                aria-label={`Move line ${index + 1} later`}
                className="px-1 text-[0.7rem] text-ash hover:text-ink disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                aria-label={`Remove line ${index + 1}`}
                className="px-1 text-[0.68rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {value.length < MAX && (
        <Button type="button" variant="secondary" onClick={() => onChange([...value, ""])}>
          Add a line
        </Button>
      )}

      {shown.length > 0 && (
        <div>
          <p className="eyebrow mb-2.5">How it reads</p>
          {/* Static, not animated — this is for checking the words and their
              order, not the movement. Blank lines are dropped on the site too. */}
          <div className="overflow-x-auto border border-black/10 bg-black/[0.02] px-4 py-4">
            <p className="flex items-center gap-6 whitespace-nowrap text-[0.62rem] uppercase tracking-[0.3em] text-stone">
              {shown.map((line, index) => (
                <span key={index} className="flex items-center gap-6">
                  {line}
                  <span aria-hidden className="h-1 w-1 rotate-45 bg-ink/50" />
                </span>
              ))}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
