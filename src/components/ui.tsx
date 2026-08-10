import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("panel", className)}>{children}</div>;
}

export function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl text-bone">{title}</h1>
        {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

type ButtonVariant = "primary" | "secondary" | "danger";

const BUTTON: Record<ButtonVariant, string> = {
  primary: "bg-gold text-bone hover:bg-gold-light hover:text-obsidian",
  secondary: "border border-white/18 text-bone hover:border-gold-light hover:text-gold-light",
  danger: "border border-danger/50 text-danger hover:bg-danger/12",
};

export function Button({
  children,
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 px-5 text-[0.72rem] uppercase tracking-[0.18em] transition-colors duration-200 disabled:pointer-events-none disabled:opacity-45",
        BUTTON[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

const TONES = {
  neutral: "border-white/20 text-muted",
  gold: "border-gold-light/50 text-gold-light",
  ok: "border-ok/45 text-ok",
  warn: "border-warn/45 text-warn",
  danger: "border-danger/45 text-danger",
} as const;

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: keyof typeof TONES;
}) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap border px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.16em]",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="eyebrow mb-2.5 block">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-2 text-[0.78rem] text-ash">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[0.8rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Th({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={cn(
        "px-5 py-4 text-[0.62rem] font-normal uppercase tracking-[0.18em] text-ash",
        className,
      )}
    >
      {children}
    </th>
  );
}

/** `children` is optional so spacer cells in a tfoot can be written as `<Td />`. */
export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-5 py-4 align-middle", className)}>{children}</td>;
}

export function EmptyState({ message }: { message: string }) {
  return (
    <Panel className="px-6 py-16 text-center text-muted">
      <p>{message}</p>
    </Panel>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="border-l-2 border-danger bg-danger/8 px-4 py-3 text-[0.88rem] text-danger">
      {children}
    </p>
  );
}
