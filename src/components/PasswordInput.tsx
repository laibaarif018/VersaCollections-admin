"use client";

import { useState } from "react";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

/**
 * A `type="password"` input with a show/hide toggle. Swapping the `type`
 * attribute is the only way to actually reveal the typed value — CSS can't
 * unmask a native password field.
 *
 * The mask dots a browser draws for `type="password"` scale with font-size,
 * and the field's usual 0.92rem renders them barely visible — bumped up here
 * (with matching letter-spacing) via inline style so it applies the same
 * whether the value is masked or revealed, with no dependence on which of
 * two same-specificity classes happens to win the cascade.
 */
export function PasswordInput({
  id,
  className,
  style,
  ...props
}: ComponentPropsWithoutRef<"input"> & { id: string }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        className={cn("field pr-11", className)}
        style={{ fontSize: "1.05rem", letterSpacing: "0.04em", ...style }}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ash transition-colors hover:text-ink"
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path
        d="M1.5 10S4.5 4 10 4s8.5 6 8.5 6-3 6-8.5 6-8.5-6-8.5-6Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.25" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path
        d="M1.5 10S4.5 4 10 4s8.5 6 8.5 6-3 6-8.5 6-8.5-6-8.5-6Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.25" />
      <path d="M3 17 17 3" strokeLinecap="round" />
    </svg>
  );
}
