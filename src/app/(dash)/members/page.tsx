import { Badge, EmptyState, PageTitle, Panel, Td, Th } from "@/components/ui";
import { ApplicationReview } from "@/components/ApplicationReview";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { ApplicationStatus, MembershipTier, Paginated, User } from "@/types/api";

export const metadata = { title: "Members" };

interface MembershipApplication {
  id: string;
  fullName: string;
  email: string;
  tier: Exclude<MembershipTier, "none">;
  message: string;
  status: ApplicationStatus;
  reviewNote: string;
  createdAt: string;
}

const TIER_LABEL: Record<MembershipTier, string> = {
  none: "—",
  atelier: "Atelier",
  maison: "Maison",
  prive: "Privé",
};

const EMPTY_USERS: Paginated<User> = { items: [], total: 0, page: 1, limit: 50, pages: 1 };
const EMPTY_APPS: Paginated<MembershipApplication> = {
  items: [],
  total: 0,
  page: 1,
  limit: 50,
  pages: 1,
};

export default async function MembersPage() {
  const [applications, users] = await Promise.all([
    api
      .get<Paginated<MembershipApplication>>("/membership/applications?limit=50")
      .catch(() => EMPTY_APPS),
    api.get<Paginated<User>>("/users?limit=50").catch(() => EMPTY_USERS),
  ]);

  const pending = applications.items.filter((a) => a.status === "pending");
  const reviewed = applications.items.filter((a) => a.status !== "pending");

  return (
    <>
      <PageTitle
        title="Members"
        subtitle={`${pending.length} application${pending.length === 1 ? "" : "s"} awaiting the committee.`}
      />

      <section className="mb-12">
        <h2 className="mb-5 text-2xl text-bone">Applications</h2>

        {applications.items.length === 0 ? (
          <EmptyState message="No membership applications yet." />
        ) : (
          <div className="space-y-4">
            {[...pending, ...reviewed].map((application) => (
              <Panel key={application.id} className="px-6 py-6">
                <div className="flex flex-wrap items-start justify-between gap-5">
                  <div className="min-w-0">
                    <p className="text-bone">
                      {application.fullName}{" "}
                      <span className="text-ash">· {application.email}</span>
                    </p>
                    <p className="mt-1.5 text-[0.8rem] text-ash">
                      {TIER_LABEL[application.tier]} · {formatDate(application.createdAt)}
                    </p>
                    {application.message && (
                      <p className="mt-4 max-w-2xl border-l border-white/12 pl-4 text-[0.88rem] leading-relaxed text-muted">
                        {application.message}
                      </p>
                    )}
                    {application.reviewNote && (
                      <p className="mt-3 text-[0.82rem] text-ash">Note: {application.reviewNote}</p>
                    )}
                  </div>

                  <div className="shrink-0">
                    {application.status === "pending" ? (
                      <ApplicationReview id={application.id} />
                    ) : (
                      <Badge tone={application.status === "approved" ? "ok" : "neutral"}>
                        {application.status}
                      </Badge>
                    )}
                  </div>
                </div>
              </Panel>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-5 text-2xl text-bone">Accounts</h2>

        {users.items.length === 0 ? (
          <EmptyState message="No accounts yet." />
        ) : (
          <Panel className="table-scroll">
            <table className="w-full min-w-[38rem] text-left text-[0.9rem]">
              <thead>
                <tr className="border-b border-white/10">
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Role</Th>
                  <Th>Membership</Th>
                  <Th>Joined</Th>
                </tr>
              </thead>
              <tbody>
                {users.items.map((user) => (
                  <tr key={user.id} className="border-b border-white/6 last:border-0">
                    <Td className="text-bone">
                      {user.firstName} {user.lastName}
                    </Td>
                    <Td className="text-muted">{user.email}</Td>
                    <Td>
                      <Badge tone={user.role === "admin" ? "gold" : "neutral"}>{user.role}</Badge>
                    </Td>
                    <Td className={user.membershipTier === "none" ? "text-ash" : "text-gold-light"}>
                      {TIER_LABEL[user.membershipTier]}
                    </Td>
                    <Td className="text-muted">{formatDate(user.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </section>
    </>
  );
}
