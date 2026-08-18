import { Badge, EmptyState, PageTitle, Panel, Td, Th } from "@/components/ui";
import { AddAdminForm } from "@/components/AddAdminForm";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import type { Paginated, User } from "@/types/api";

export const metadata = { title: "Administrators" };

const EMPTY: Paginated<User> = { items: [], total: 0, page: 1, limit: 50, pages: 1 };

export default async function AdminsPage() {
  const [admins, me] = await Promise.all([
    api.get<Paginated<User>>("/users?role=admin&limit=50").catch(() => EMPTY),
    getCurrentUser(),
  ]);

  return (
    <>
      <PageTitle
        title="Administrators"
        subtitle={`${admins.total} ${admins.total === 1 ? "person has" : "people have"} full access to this panel.`}
      />

      <div className="space-y-6">
        {admins.items.length === 0 ? (
          <EmptyState message="No administrators listed." />
        ) : (
          <Panel className="table-scroll">
            <table className="w-full min-w-[36rem] text-left text-[0.9rem]">
              <thead>
                <tr className="border-b border-line">
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Added</Th>
                </tr>
              </thead>
              <tbody>
                {admins.items.map((admin) => (
                  <tr key={admin.id} className="border-b border-line last:border-0">
                    <Td>
                      <span className="text-ink">
                        {admin.firstName} {admin.lastName}
                      </span>
                      {me?.id === admin.id && (
                        <span className="ml-2 align-middle">
                          <Badge tone="gold">You</Badge>
                        </span>
                      )}
                    </Td>
                    <Td className="text-stone">{admin.email}</Td>
                    <Td className="text-stone">{formatDate(admin.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}

        <AddAdminForm />
      </div>
    </>
  );
}
