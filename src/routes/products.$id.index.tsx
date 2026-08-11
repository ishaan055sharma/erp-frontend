import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Pencil, PackagePlus, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState, GlassCard, SkeletonRows, StatusBadge } from "@/components/ui-kit";
import { Field, inputCls } from "@/components/customer-form";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

export const Route = createFileRoute("/products/$id/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Product detail — Dragonstone Grid" },
      { name: "description", content: "Product details and stock movement history." },
      { property: "og:title", content: "Product detail — Dragonstone Grid" },
      { property: "og:description", content: "Product details and full stock movement history." },
    ],
  }),
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const allowed = can.manageStock(user?.role);
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("1");
  const [type, setType] = useState<"IN" | "OUT">("IN");
  const [reason, setReason] = useState("");

  const query = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const d = (await api.get(`/products/${id}`)).data as { data?: Product } & Product;
      return d.data ?? d;
    },
  });

  const move = useMutation({
    mutationFn: async () =>
      api.post(`/products/${id}/stock-movements`, {
        quantity: Number(qty),
        type,
        ...(reason ? { reason } : {}),
      }),
    onSuccess: () => {
      toast.success("Stock movement recorded");
      setOpen(false);
      setQty("1");
      setReason("");
      qc.invalidateQueries({ queryKey: ["product", id] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err) => toast.error(apiError(err, "Could not record stock movement")),
  });

  const p = query.data;
  const low = p ? p.currentStock <= p.minStockAlert : false;

  return (
    <AppShell
      title={p?.name ?? "Product"}
      breadcrumbs={[{ label: "Products", to: "/products" }, { label: p?.name ?? "Detail" }]}
      actions={
        allowed && p ? (
          <>
            <Link
              to="/products/$id/edit"
              params={{ id }}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Link>
            <button
              onClick={() => setOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110"
            >
              <PackagePlus className="h-3.5 w-3.5" /> Stock movement
            </button>
          </>
        ) : null
      }
    >
      {query.isLoading ? (
        <GlassCard hover={false}>
          <SkeletonRows rows={6} cols={3} />
        </GlassCard>
      ) : query.isError || !p ? (
        <GlassCard hover={false}>
          <EmptyState title="Couldn't load product" hint={apiError(query.error)} />
        </GlassCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <GlassCard className="p-6">
            <h2 className="text-sm font-semibold">Details</h2>
            <p
              className={cn(
                "mt-4 text-4xl font-semibold tabular-nums",
                low ? "text-warning" : "text-foreground",
              )}
            >
              {p.currentStock}
              <span className="ml-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                in stock
              </span>
            </p>
            <dl className="mt-5 space-y-3 text-sm">
              {[
                ["SKU", p.sku],
                ["Category", p.category],
                ["Unit price", Number(p.unitPrice).toFixed(2)],
                ["Min stock alert", String(p.minStockAlert)],
                ["Location", p.location],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex justify-between gap-4">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">{k}</dt>
                  <dd className="text-right">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          </GlassCard>

          <GlassCard hover={false} className="overflow-hidden lg:col-span-2">
            <div className="border-b border-border/70 px-5 py-4">
              <h2 className="text-sm font-semibold">Stock movements</h2>
            </div>
            {!p.stockMovements?.length ? (
              <EmptyState title="No stock movements yet" hint="Record an IN or OUT movement." />
            ) : (
              <div className="max-h-[52vh] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-surface-2 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-5 py-2.5 text-left font-semibold">Type</th>
                      <th className="px-5 py-2.5 text-right font-semibold">Quantity</th>
                      <th className="px-5 py-2.5 text-left font-semibold">Reason</th>
                      <th className="px-5 py-2.5 text-right font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.stockMovements.map((m) => (
                      <tr
                        key={m.id}
                        className="border-t border-border/60 transition-colors hover:bg-surface-2/50"
                      >
                        <td className="px-5 py-3">
                          <StatusBadge status={m.type} />
                        </td>
                        <td className="px-5 py-3 text-right tabular-nums">{m.quantity}</td>
                        <td className="px-5 py-3 text-muted-foreground">{m.reason || "—"}</td>
                        <td className="px-5 py-3 text-right text-muted-foreground">
                          {m.createdAt ? new Date(m.createdAt).toLocaleString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="glass w-full max-w-sm rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Record stock movement</h3>
              <button onClick={() => setOpen(false)} aria-label="Close">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(qty);
                if (!Number.isInteger(n) || n <= 0) {
                  toast.error("Quantity must be a positive whole number");
                  return;
                }
                move.mutate();
              }}
            >
              <Field label="Type">
                <select
                  className={inputCls}
                  value={type}
                  onChange={(e) => setType(e.target.value as "IN" | "OUT")}
                >
                  <option value="IN">IN — add stock</option>
                  <option value="OUT">OUT — remove stock</option>
                </select>
              </Field>
              <Field label="Quantity">
                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
              </Field>
              <Field label="Reason">
                <input
                  className={inputCls}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Purchase, damage, correction…"
                />
              </Field>
              <button
                type="submit"
                disabled={move.isPending}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-60"
              >
                {move.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save movement
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
