import { Sidebar } from "@/components/Sidebar";
import { requireAdmin } from "@/lib/guard";

/**
 * Every page in this group is admin-only — the guard runs here so no
 * individual page can forget it.
 */
export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  const user = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar user={user} />
      <main className="min-w-0 flex-1 px-5 py-10 sm:px-8 lg:px-12">{children}</main>
    </div>
  );
}
