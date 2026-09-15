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
  { href: "/customers", label: "Customers" },
  { href: "/reviews", label: "Reviews" },
  { href: "/settings", label: "Settings" },
  { href: "/admins", label: "Administrators" },
];

export function Sidebar({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  return (
    <aside className="glass-shell sticky top-0 z-40 flex h-auto flex-col border-b lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="px-6 py-5">
        <Link href="/" className="block">
          <p className="font-display text-[0.95rem] uppercase tracking-[0.34em] text-ink">Versa</p>
          <p className="eyebrow mt-1.5">Administration</p>
        </Link>
      </div>

      <nav aria-label="Admin sections" className="px-3 pb-3">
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
                      ? "border-gold bg-gold/8 text-gold"
                      : "border-transparent text-stone hover:bg-black/4 hover:text-ink",
                  )}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* `mt-auto` rather than `flex-1` on the nav above: both push this to the
          foot of the full-height column, but the spare space belongs to no
          block in particular, so it sits in the margin instead of inflating
          the nav's hit area. */}
      <div className="border-t border-line px-6 py-4 lg:mt-auto">
        {/* The account block doubles as the way in to the profile page. */}
        <Link
          href="/profile"
          aria-current={pathname.startsWith("/profile") ? "page" : undefined}
          className="block"
        >
          <p
            className={cn(
              "truncate text-[0.85rem] transition-colors",
              pathname.startsWith("/profile") ? "text-gold" : "text-ink hover:text-gold-deep",
            )}
          >
            {user.firstName} {user.lastName}
          </p>
          <p className="eyebrow mt-1">{user.role} · Edit profile</p>
        </Link>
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
          className="mt-3 min-h-11 text-[0.68rem] uppercase tracking-[0.2em] text-ash transition-colors hover:text-danger disabled:opacity-50"
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </aside>
  );
}
