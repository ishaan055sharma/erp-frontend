import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, Package, AlertTriangle, FileText, Plus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { CountUp, EmptyState, GlassCard, SkeletonRows, StatusBadge } from "@/components/ui-kit";
import { api } from "@/lib/api";
import { can } from "@/lib/permissions";
import { useAuth } from "@/lib/auth";
import type { Challan, Customer, Paged, Product } from "@/lib/types";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Dashboard — Dragonstone Grid" },
      {
        name: "description",
        content: "Live KPIs for customers, inventory and delivery challans.",
      },
      { property: "og:title", content: "Dashboard — Dragonstone Grid" },
      {
        property: "og:description",
        content: "Live KPIs for customers, inventory and delivery challans.",
      },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user } = useAuth();

  const customers = useQuery({
    queryKey: ["dash", "customers"],
    queryFn: async () => (await api.get<Paged<Customer>>("/customers?page=1&limit=1")).data,
  });
  const products = useQuery({
    queryKey: ["dash", "products"],
    queryFn: async () => (await api.get<Paged<Product>>("/products?page=1&limit=1")).data,
  });
  const lowStock = useQuery({
    queryKey: ["dash", "lowStock"],
    queryFn: async () =>
      (await api.get<Paged<Product>>("/products?page=1&limit=1&lowStock=true")).data,
  });
  const challans = useQuery({
    queryKey: ["dash", "challans"],
    queryFn: async () => (await api.get<Paged<Challan>>("/challans?page=1&limit=10")).data,
  });

  const kpis = [
    { label: "Total customers", value: customers.data?.pagination.total, icon: Users },
    { label: "Total products", value: products.data?.pagination.total, icon: Package },
    { label: "Low stock items", value: lowStock.data?.pagination.total, icon: AlertTriangle },
    { label: "Total challans", value: challans.data?.pagination.total, icon: FileText },
  ];

  return (
    <AppShell
      title={`Good to see you, ${user?.name?.split(" ")[0] ?? ""}`}
      actions={
        <>
          {can.manageCustomers(user?.role) && (
            <Link
              to="/customers/new"
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Plus className="h-3.5 w-3.5" /> Customer
            </Link>
          )}
          {can.manageProducts(user?.role) && (
            <Link
              to="/products/new"
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Plus className="h-3.5 w-3.5" /> Product
            </Link>
          )}
          {can.createChallan(user?.role) && (
            <Link
              to="/challans/new"
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" /> New challan
            </Link>
          )}
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <GlassCard key={k.label} className="p-5">
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {k.label}
              </p>
              <k.icon className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-4 text-3xl font-semibold tabular-nums tracking-tight">
              {k.value === undefined ? (
                <span className="inline-block h-8 w-16 animate-pulse rounded bg-muted/70" />
              ) : (
                <CountUp value={k.value} />
              )}
            </p>
          </GlassCard>
        ))}
      </div>

      <GlassCard hover={false} className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/70 px-5 py-4">
          <h2 className="text-sm font-semibold">Recent challans</h2>
          <Link to="/challans" className="text-xs text-primary hover:underline">
            View all
          </Link>
        </div>
        {challans.isLoading ? (
          <SkeletonRows rows={5} cols={5} />
        ) : challans.isError ? (
          <EmptyState title="Couldn't load challans" hint="Check your API connection." />
        ) : !challans.data?.data.length ? (
          <EmptyState title="No challans yet" hint="Create your first delivery challan." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-2/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-5 py-2.5 text-left font-semibold">Challan</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Customer</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Qty</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {challans.data.data.slice(0, 10).map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-border/60 transition-colors hover:bg-surface-2/50"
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
                    <td className="px-5 py-3 text-muted-foreground">{c.customer?.name ?? "—"}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{c.totalQuantity}</td>
                    <td className="px-5 py-3 text-right text-muted-foreground tabular-nums">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </AppShell>
  );
}
