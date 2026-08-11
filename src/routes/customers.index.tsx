import { createFileRoute, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import {
  EmptyState,
  GlassCard,
  Pager,
  SkeletonRows,
  SortHeader,
  StatusBadge,
} from "@/components/ui-kit";
import { api, apiError } from "@/lib/api";
import { can } from "@/lib/permissions";
import { useAuth } from "@/lib/auth";
import { inputCls } from "@/components/customer-form";
import type { Customer, Paged } from "@/lib/types";

export const Route = createFileRoute("/customers/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Customers — Dragonstone Grid" },
      { name: "description", content: "Manage customer records, contact info, and status." },
      { property: "og:title", content: "Customers — Dragonstone Grid" },
      { property: "og:description", content: "Search, filter and manage your customer base." },
    ],
  }),
  component: CustomersPage,
});

type SortKey = "name" | "mobile" | "customerType" | "status";

function CustomersPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [customerType, setCustomerType] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "name",
    dir: "asc",
  });

  const query = useQuery({
    queryKey: ["customers", page, search, status, customerType],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      if (customerType) params.set("customerType", customerType);
      return (await api.get<Paged<Customer>>(`/customers?${params.toString()}`)).data;
    },
  });

  const rows = useMemo(() => {
    const data = query.data?.data ?? [];
    return [...data].sort((a, b) => {
      const av = String(a[sort.key] ?? "").toLowerCase();
      const bv = String(b[sort.key] ?? "").toLowerCase();
      return sort.dir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [query.data, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));

  return (
    <AppShell
      title="Customers"
      breadcrumbs={[{ label: "Customers" }]}
      actions={
        can.manageCustomers(user?.role) ? (
          <Link
            to="/customers/new"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            <Plus className="h-3.5 w-3.5" /> New customer
          </Link>
        ) : null
      }
    >
      <GlassCard hover={false} className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/70 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name, mobile, business…"
              className={`${inputCls} pl-9`}
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className={`${inputCls} w-40`}
          >
            <option value="">All statuses</option>
            <option value="LEAD">Lead</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <select
            value={customerType}
            onChange={(e) => {
              setPage(1);
              setCustomerType(e.target.value);
            }}
            className={`${inputCls} w-44`}
          >
            <option value="">All types</option>
            <option value="RETAIL">Retail</option>
            <option value="WHOLESALE">Wholesale</option>
            <option value="DISTRIBUTOR">Distributor</option>
          </select>
        </div>

        {query.isLoading ? (
          <SkeletonRows rows={8} cols={5} />
        ) : query.isError ? (
          <EmptyState title="Couldn't load customers" hint={apiError(query.error)} />
        ) : !rows.length ? (
          <EmptyState title="No customers found" hint="Try adjusting your search or filters." />
        ) : (
          <div className="max-h-[62vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-surface-2 backdrop-blur-xl">
                <tr>
                  <th className="px-5 py-3 text-left">
                    <SortHeader
                      label="Name"
                      active={sort.key === "name"}
                      dir={sort.dir}
                      onClick={() => toggleSort("name")}
                    />
                  </th>
                  <th className="px-5 py-3 text-left">
                    <SortHeader
                      label="Mobile"
                      active={sort.key === "mobile"}
                      dir={sort.dir}
                      onClick={() => toggleSort("mobile")}
                    />
                  </th>
                  <th className="px-5 py-3 text-left">
                    <SortHeader
                      label="Type"
                      active={sort.key === "customerType"}
                      dir={sort.dir}
                      onClick={() => toggleSort("customerType")}
                    />
                  </th>
                  <th className="px-5 py-3 text-left">
                    <SortHeader
                      label="Status"
                      active={sort.key === "status"}
                      dir={sort.dir}
                      onClick={() => toggleSort("status")}
                    />
                  </th>
                  <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Business
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-border/60 transition-colors hover:bg-surface-2/60"
                  >
                    <td className="px-5 py-3 font-medium">
                      <Link
                        to="/customers/$id"
                        params={{ id: c.id }}
                        className="hover:text-primary hover:underline"
                      >
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3 tabular-nums text-muted-foreground">{c.mobile}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={c.customerType} />
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-3 text-right text-muted-foreground">
                      {c.businessName || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {query.data ? (
          <Pager
            page={query.data.pagination.page}
            totalPages={query.data.pagination.totalPages}
            total={query.data.pagination.total}
            onPage={setPage}
          />
        ) : null}
      </GlassCard>
    </AppShell>
  );
}
