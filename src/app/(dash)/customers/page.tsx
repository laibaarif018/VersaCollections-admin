import Link from "next/link";
import { EmptyState, PageTitle, Panel, Td, Th } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Paginated, User } from "@/types/api";

export const metadata = { title: "Customers" };

/** The API caps `search` at 80 characters and 400s on a longer one. */
const MAX_SEARCH = 80;

const EMPTY: Paginated<User> = { items: [], total: 0, page: 1, limit: 50, pages: 1 };

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  const params = await searchParams;
  const raw = typeof params.search === "string" ? params.search : "";
  const search = raw.trim().slice(0, MAX_SEARCH);

  const query = new URLSearchParams({ role: "customer", limit: "50" });
  if (search) query.set("search", search);

  const customers = await api.get<Paginated<User>>(`/users?${query.toString()}`).catch(() => EMPTY);

  const subtitle = search
    ? `${customers.total} matching “${search}”.`
    : `${customers.total} ${customers.total === 1 ? "customer has" : "customers have"} an account.`;

  return (
    <>
      <PageTitle title="Customers" subtitle={subtitle} />

      <form action="/customers" method="get" className="mb-7 flex flex-wrap items-center gap-2">
        <input
          type="search"
          name="search"
          defaultValue={search}
          maxLength={MAX_SEARCH}
          placeholder="Search name or email"
          aria-label="Search customers"
          className="field h-11 w-full sm:w-80"
        />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center border border-black/12 px-4 text-[0.68rem] uppercase tracking-[0.16em] text-ink transition-colors hover:border-gold hover:text-gold-deep"
        >
          Search
        </button>
        {search && (
          <Link
            href="/customers"
            className="inline-flex min-h-11 items-center px-2 text-[0.68rem] uppercase tracking-[0.16em] text-ash transition-colors hover:text-danger"
          >
            Clear
          </Link>
        )}
      </form>

      {customers.items.length === 0 ? (
        <EmptyState message={search ? "No customers match that search." : "No customers yet."} />
      ) : (
        <Panel className="table-scroll">
          <table className="w-full min-w-[40rem] text-left text-[0.9rem]">
            <thead>
              <tr className="border-b border-line">
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Joined</Th>
              </tr>
            </thead>
            <tbody>
              {customers.items.map((customer) => (
                <tr key={customer.id} className="border-b border-line last:border-0">
                  <Td>
                    <Link href={`/customers/${customer.id}`} className="text-ink hover:text-gold-deep">
                      {customer.firstName} {customer.lastName}
                    </Link>
                  </Td>
                  <Td className="text-stone">{customer.email}</Td>
                  <Td className="text-stone">{formatDate(customer.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </>
  );
}
