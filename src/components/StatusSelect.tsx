"use client";

import type { ProductStatus } from "@/types/api";

/**
 * The status filter, as a control inside the products filter form.
 *
 * Changing it submits the form it sits in, so the filter applies on selection
 * rather than needing the Search button. Without JavaScript it still works —
 * it is a plain `<select name="status">` and the button submits it.
 *
 * `key` is the server's current value: when a navigation lands with a
 * different status the select remounts and picks up the new default, which an
 * uncontrolled input would otherwise ignore.
 */
export function StatusSelect({
  value,
  options,
}: {
  value: string;
  options: { value: ProductStatus | ""; label: string }[];
}) {
  return (
    <select
      key={value}
      id="status"
      name="status"
      defaultValue={value}
      aria-label="Filter by status"
      className="field h-11 w-full sm:w-44"
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {options.map((option) => (
        <option key={option.value || "any"} value={option.value} className="bg-surface">
          {option.label}
        </option>
      ))}
    </select>
  );
}
