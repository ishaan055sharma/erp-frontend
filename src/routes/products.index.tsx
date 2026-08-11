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
} from "@/components/ui-kit";
import { api, apiError } from "@/lib/api";
import { can } from "@/lib/permissions";
import { useAuth } from "@/lib/auth";
import { inputCls } from "@/components/customer-form";
import { cn } from "@/lib/utils";
import type { Paged, Product } from "@/lib/types";

export const Route = createFileRoute("/products/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Products — Dragonstone Grid" },
      { name: "description", content: "Inventory management and product catalog." },
      { property: "og:title", content: "Products — Dragonstone Grid" },
      { property: "og:description", content: "Inventory catalog with live stock levels and alerts." },
    ],
  }),
  component: ProductsPage,
});

type SortKey = "name" | "sku" | "category" | "unitPrice" | "currentStock";

function ProductsPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [lowStock, setLowStock] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "name",
    dir: "asc",
  });

  const query = useQuery({
    queryKey: ["products", page, search, lowStock],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (search) params.set("search", search);
      if (lowStock) params.set("lowStock", "true");
      return (await api.get<Paged<Product>>(`/products?${params.toString()}`)).data;
    },
  });

  const rows = useMemo(() => {
    const data = query.data?.data ?? [];
    return [...data].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === "number" && typeof bv === "number")
        return sort.dir === "asc" ? av - bv : bv - av;
      const as = String(av ?? "").toLowerCase();
      const bs = String(bv ?? "").toLowerCase();
      return sort.dir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
    });
  }, [query.data, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));

  return (
    <AppShell
      title="Products"
      breadcrumbs={[{ label: "Products" }]}
      actions={
        can.manageProducts(user?.role) ? (
          <Link
            to="/products/new"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            <Plus className="h-3.5 w-3.5" /> New product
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
              placeholder="Search name, SKU, category…"
              className={`${inputCls} pl-9`}
            />
          </div>
          <button
            onClick={() => {
              setPage(1);
              setLowStock((v) => !v);
            }}
            className={cn(
              "rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
              lowStock
                ? "border-warning/40 bg-warning/10 text-warning"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            Low stock only
          </button>
        </div>

        {query.isLoading ? (
          <SkeletonRows rows={8} cols={5} />
        ) : query.isError ? (
          <EmptyState title="Couldn't load products" hint={apiError(query.error)} />
        ) : !rows.length ? (
          <EmptyState title="No products found" hint="Try a different search or filter." />
        ) : (
          <div className="max-h-[62vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-surface-2 backdrop-blur-xl">
                <tr>
                  {(
                    [
                      ["Name", "name"],
                      ["SKU", "sku"],
                      ["Category", "category"],
                      ["Unit price", "unitPrice"],
                      ["Stock", "currentStock"],
                    ] as [string, SortKey][]
                  ).map(([label, key], i) => (
                    <th key={key} className={cn("px-5 py-3", i > 2 ? "text-right" : "text-left")}>
                      <SortHeader
                        label={label}
                        active={sort.key === key}
                        dir={sort.dir}
                        onClick={() => toggleSort(key)}
                        className={i > 2 ? "ml-auto" : ""}
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const low = p.currentStock <= p.minStockAlert;
                  const critical = p.currentStock === 0;
                  return (
                    <tr
                      key={p.id}
                      className="border-t border-border/60 transition-colors hover:bg-surface-2/60"
                    >
                      <td className="px-5 py-3 font-medium">
                        <Link
                          to="/products/$id"
                          params={{ id: p.id }}
                          className="hover:text-primary hover:underline"
                        >
                          {p.name}
                        </Link>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{p.sku}</td>
                      <td className="px-5 py-3 text-muted-foreground">{p.category || "—"}</td>
                      <td className="px-5 py-3 text-right tabular-nums">
                        {Number(p.unitPrice).toFixed(2)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={cn(
                            "inline-flex rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums",
                            critical
                              ? "bg-destructive/12 text-destructive"
                              : low
                                ? "bg-warning/12 text-warning"
                                : "text-foreground",
                          )}
                        >
                          {p.currentStock}
                        </span>
                      </td>
                    </tr>
                  );
                })}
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
