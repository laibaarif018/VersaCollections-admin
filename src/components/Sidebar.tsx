"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { clientApi } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import type { User } from "@/types/api";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/products", label: "Products" },
  { href: "/categories", label: "Collections" },
  { href: "/orders", label: "Orders" },
  { href: "/members", label: "Members" },
];

export function Sidebar({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  return (
    <aside className="glass-shell sticky top-0 z-40 flex h-auto flex-col border-b lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="px-6 py-6">
        <Link href="/" className="block">
          <p className="font-display text-[0.95rem] uppercase tracking-[0.34em] text-bone">Versa</p>
          <p className="eyebrow mt-1.5">Administration</p>
        </Link>
      </div>

      <nav aria-label="Admin sections" className="px-3 pb-4 lg:flex-1">
        <ul className="flex flex-wrap gap-1 lg:flex-col">
          {LINKS.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center border-l-2 px-4 text-[0.72rem] uppercase tracking-[0.18em] transition-colors duration-200",
                    active
                      ? "border-gold-light bg-white/5 text-gold-light"
                      : "border-transparent text-muted hover:bg-white/4 hover:text-bone",
                  )}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 px-6 py-5">
        <p className="truncate text-[0.85rem] text-bone">
          {user.firstName} {user.lastName}
        </p>
        <p className="eyebrow mt-1">{user.role}</p>
        <button
          type="button"
          disabled={signingOut}
          onClick={async () => {
            setSigningOut(true);
            try {
              await clientApi.post("/auth/logout");
            } finally {
              router.push("/login");
              router.refresh();
            }
          }}
          className="mt-4 min-h-11 text-[0.68rem] uppercase tracking-[0.2em] text-ash transition-colors hover:text-danger disabled:opacity-50"
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </aside>
  );
}
