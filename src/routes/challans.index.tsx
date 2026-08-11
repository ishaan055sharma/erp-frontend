import { createFileRoute, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState, GlassCard, Pager, SkeletonRows, StatusBadge } from "@/components/ui-kit";
import { api, apiError } from "@/lib/api";
import { can } from "@/lib/permissions";
import { useAuth } from "@/lib/auth";
import { inputCls } from "@/components/customer-form";
import type { Challan, Customer, Paged } from "@/lib/types";

export const Route = createFileRoute("/challans/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Challans — Dragonstone Grid" },
      { name: "description", content: "Delivery challans and dispatch records." },
      { property: "og:title", content: "Challans — Dragonstone Grid" },
      {
        property: "og:description",
        content: "Track delivery challans, statuses and dispatch quantities.",
      },
    ],
  }),
  component: ChallansPage,
});

function ChallansPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [customerId, setCustomerId] = useState("");

  const customers = useQuery({
    queryKey: ["customers", "all-select"],
    queryFn: async () => (await api.get<Paged<Customer>>("/customers?page=1&limit=100")).data.data,
  });

  const query = useQuery({
    queryKey: ["challans", page, status, customerId],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status) params.set("status", status);
      if (customerId) params.set("customerId", customerId);
      return (await api.get<Paged<Challan>>(`/challans?${params.toString()}`)).data;
    },
  });

  return (
    <AppShell
      title="Delivery challans"
      breadcrumbs={[{ label: "Challans" }]}
      actions={
        can.createChallan(user?.role) ? (
          <Link
            to="/challans/new"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            <Plus className="h-3.5 w-3.5" /> New challan
          </Link>
        ) : null
      }
    >
      <GlassCard hover={false} className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/70 p-4">
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className={`${inputCls} w-44`}
          >
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select
            value={customerId}
            onChange={(e) => {
              setPage(1);
              setCustomerId(e.target.value);
            }}
            className={`${inputCls} w-64`}
          >
            <option value="">All customers</option>
            {(customers.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {query.isLoading ? (
          <SkeletonRows rows={8} cols={5} />
        ) : query.isError ? (
          <EmptyState title="Couldn't load challans" hint={apiError(query.error)} />
        ) : !query.data?.data.length ? (
          <EmptyState title="No challans found" hint="Adjust filters or create a new challan." />
        ) : (
          <div className="max-h-[62vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-surface-2 text-[11px] uppercase tracking-wider text-muted-foreground backdrop-blur-xl">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Challan</th>
                  <th className="px-5 py-3 text-left font-semibold">Customer</th>
                  <th className="px-5 py-3 text-left font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Total qty</th>
                  <th className="px-5 py-3 text-right font-semibold">Created</th>
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-border/60 transition-colors hover:bg-surface-2/60"
                  >
                    <td className="px-5 py-3 font-medium">
                      <Link
                        to="/challans/$id"
                        params={{ id: c.id }}
                        className="hover:text-primary hover:underline"
                      >
                        {c.challanNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-foreground">{c.customer?.name ?? "—"}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {c.customer?.mobile ?? ""}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{c.totalQuantity}</td>
                    <td className="px-5 py-3 text-right text-muted-foreground">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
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
