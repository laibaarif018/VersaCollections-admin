import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { Panel } from "@/components/ui";

export const metadata: Metadata = { title: "Sign In" };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-16">
      <Panel className="w-full max-w-md px-8 py-12">
        <p className="font-display text-[0.95rem] uppercase tracking-[0.34em] text-bone">Versa</p>
        <p className="eyebrow mt-1.5">Administration</p>

        <h1 className="mt-10 text-2xl text-bone">Sign in</h1>
        <p className="mt-3 text-[0.9rem] text-muted">
          This panel is restricted to house administrators.
        </p>

        <div className="mt-9">
          <Suspense fallback={null}>
            <AdminLoginForm />
          </Suspense>
        </div>
      </Panel>
    </main>
  );
}
