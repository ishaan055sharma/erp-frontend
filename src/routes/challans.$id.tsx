import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState, GlassCard, SkeletonRows, StatusBadge } from "@/components/ui-kit";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import type { Challan } from "@/lib/types";

export const Route = createFileRoute("/challans/$id")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Challan detail — Dragonstone Grid" },
      { name: "description", content: "View delivery challan details." },
      { property: "og:title", content: "Challan detail — Dragonstone Grid" },
      {
        property: "og:description",
        content: "Printable delivery challan with line items and totals.",
      },
    ],
  }),
  component: ChallanDetailPage,
});

function ChallanDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["challan", id],
    queryFn: async () => {
      const d = (await api.get(`/challans/${id}`)).data as { data?: Challan } & Challan;
      return d.data ?? d;
    },
  });

  const action = useMutation({
    mutationFn: async (kind: "confirm" | "cancel") => api.post(`/challans/${id}/${kind}`),
    onSuccess: (_res, kind) => {
      toast.success(kind === "confirm" ? "Challan confirmed" : "Challan cancelled");
      qc.invalidateQueries({ queryKey: ["challan", id] });
      qc.invalidateQueries({ queryKey: ["challans"] });
    },
    onError: (err) => toast.error(apiError(err, "Action failed")),
  });

  const c = query.data;
  const items = c?.items ?? [];
  const grandTotal = items.reduce((s, i) => s + Number(i.unitPriceSnapshot) * i.quantity, 0);

  const canConfirm = c?.status === "DRAFT" && can.confirmChallan(user?.role);
  const canCancel =
    (c?.status === "DRAFT" || c?.status === "CONFIRMED") && can.cancelChallan(user?.role);

  return (
    <AppShell
      title={c?.challanNumber ?? "Challan"}
      breadcrumbs={[{ label: "Challans", to: "/challans" }, { label: c?.challanNumber ?? "Detail" }]}
      actions={
        c ? (
          <>
            {canConfirm ? (
              <button
                onClick={() => action.mutate("confirm")}
                disabled={action.isPending}
                className="flex items-center gap-1.5 rounded-lg bg-success px-3 py-2 text-xs font-semibold text-background transition-all hover:brightness-110 disabled:opacity-60"
              >
                {action.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Confirm
              </button>
            ) : null}
            {canCancel ? (
              <button
                onClick={() => action.mutate("cancel")}
                disabled={action.isPending}
                className="flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
              >
                <XCircle className="h-3.5 w-3.5" /> Cancel
              </button>
            ) : null}
          </>
        ) : null
      }
    >
      {query.isLoading ? (
        <GlassCard hover={false}>
          <SkeletonRows rows={7} cols={4} />
        </GlassCard>
      ) : query.isError || !c ? (
        <GlassCard hover={false}>
          <EmptyState title="Couldn't load challan" hint={apiError(query.error)} />
        </GlassCard>
      ) : (
        <GlassCard hover={false} className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-border/70 p-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                Delivery challan
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">{c.challanNumber}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {c.createdAt ? new Date(c.createdAt).toLocaleString() : ""}
              </p>
            </div>
            <StatusBadge status={c.status} />
          </div>

          <div className="grid gap-6 border-b border-border/70 p-6 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Billed to</p>
              <p className="mt-1 text-sm font-semibold">
                {c.customer?.id ? (
                  <Link
                    to="/customers/$id"
                    params={{ id: c.customer.id }}
                    className="hover:text-primary hover:underline"
                  >
                    {c.customer?.name}
                  </Link>
                ) : (
                  (c.customer?.name ?? "—")
                )}
              </p>
              <p className="text-xs text-muted-foreground">{c.customer?.mobile}</p>
              {c.customer?.businessName ? (
                <p className="text-xs text-muted-foreground">{c.customer.businessName}</p>
              ) : null}
              {c.customer?.address ? (
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">{c.customer.address}</p>
              ) : null}
            </div>
            <div className="md:text-right">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Total quantity</p>
              <p className="text-2xl font-semibold tabular-nums">{c.totalQuantity}</p>
            </div>
          </div>

          {!items.length ? (
            <EmptyState title="No line items on this challan" />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-surface-2/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-6 py-2.5 text-left font-semibold">Product</th>
                  <th className="px-6 py-2.5 text-left font-semibold">SKU</th>
                  <th className="px-6 py-2.5 text-right font-semibold">Unit price</th>
                  <th className="px-6 py-2.5 text-right font-semibold">Qty</th>
                  <th className="px-6 py-2.5 text-right font-semibold">Line total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={it.id ?? i} className="border-t border-border/60">
                    <td className="px-6 py-3 font-medium">{it.productNameSnapshot}</td>
                    <td className="px-6 py-3 font-mono text-xs text-muted-foreground">
                      {it.skuSnapshot}
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums">
                      {Number(it.unitPriceSnapshot).toFixed(2)}
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums">{it.quantity}</td>
                    <td className="px-6 py-3 text-right tabular-nums">
                      {(Number(it.unitPriceSnapshot) * it.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border">
                  <td colSpan={4} className="px-6 py-4 text-right text-sm font-semibold">
                    Grand total
                  </td>
                  <td className="px-6 py-4 text-right text-lg font-semibold tabular-nums text-primary">
                    {grandTotal.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </GlassCard>
      )}
    </AppShell>
  );
}
