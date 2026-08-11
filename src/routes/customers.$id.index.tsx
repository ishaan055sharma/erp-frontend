import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState, GlassCard, SkeletonRows, StatusBadge } from "@/components/ui-kit";
import { Field, inputCls } from "@/components/customer-form";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import type { Customer } from "@/lib/types";

export const Route = createFileRoute("/customers/$id/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Customer detail — Dragonstone Grid" },
      { name: "description", content: "Customer account details and delivery history." },
      { property: "og:title", content: "Customer detail — Dragonstone Grid" },
      {
        property: "og:description",
        content: "Customer profile, follow-up timeline and challan history.",
      },
    ],
  }),
  component: CustomerDetailPage,
});

function unwrap(payload: unknown): Customer {
  const d = payload as { data?: Customer } & Customer;
  return d.data ?? d;
}

function CustomerDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const editable = can.manageCustomers(user?.role);
  const [note, setNote] = useState("");
  const [followUpAt, setFollowUpAt] = useState("");

  const query = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => unwrap((await api.get(`/customers/${id}`)).data),
  });

  const addFollowUp = useMutation({
    mutationFn: async () =>
      api.post(`/customers/${id}/follow-ups`, {
        note: note.trim(),
        ...(followUpAt ? { followUpAt } : {}),
      }),
    onSuccess: () => {
      toast.success("Follow-up added");
      setNote("");
      setFollowUpAt("");
      qc.invalidateQueries({ queryKey: ["customer", id] });
    },
    onError: (err) => toast.error(apiError(err, "Could not add follow-up")),
  });

  const c = query.data;

  return (
    <AppShell
      title={c?.name ?? "Customer"}
      breadcrumbs={[{ label: "Customers", to: "/customers" }, { label: c?.name ?? "Detail" }]}
      actions={
        editable && c ? (
          <Link
            to="/customers/$id/edit"
            params={{ id }}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition-colors hover:border-primary/50 hover:text-primary"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Link>
        ) : null
      }
    >
      {query.isLoading ? (
        <GlassCard hover={false}>
          <SkeletonRows rows={6} cols={3} />
        </GlassCard>
      ) : query.isError || !c ? (
        <GlassCard hover={false}>
          <EmptyState title="Couldn't load customer" hint={apiError(query.error)} />
        </GlassCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <GlassCard className="p-6 lg:col-span-1">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Profile</h2>
              <StatusBadge status={c.status} />
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              {[
                ["Mobile", c.mobile],
                ["Email", c.email],
                ["Business", c.businessName],
                ["GST", c.gstNumber],
                ["Type", c.customerType],
                ["Address", c.address],
                [
                  "Follow-up date",
                  c.followUpDate ? new Date(c.followUpDate).toLocaleDateString() : null,
                ],
                ["Notes", c.notes],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex justify-between gap-4">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">{k}</dt>
                  <dd className="max-w-[60%] text-right">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          </GlassCard>

          <div className="space-y-6 lg:col-span-2">
            <GlassCard hover={false} className="p-6">
              <h2 className="text-sm font-semibold">Follow-ups</h2>
              {editable ? (
                <form
                  className="mt-4 grid gap-3 md:grid-cols-[1fr_180px_auto]"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (note.trim().length < 2) {
                      toast.error("Write a short note first");
                      return;
                    }
                    addFollowUp.mutate();
                  }}
                >
                  <Field label="Note">
                    <input
                      className={inputCls}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Called about pending order…"
                    />
                  </Field>
                  <Field label="Follow-up at">
                    <input
                      type="date"
                      className={inputCls}
                      value={followUpAt}
                      onChange={(e) => setFollowUpAt(e.target.value)}
                    />
                  </Field>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={addFollowUp.isPending}
                      className="flex h-[38px] items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-60"
                    >
                      {addFollowUp.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      Add
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="mt-6 space-y-4 border-l border-border/70 pl-5">
                {!c.followUps?.length ? (
                  <p className="text-xs text-muted-foreground">No follow-ups logged yet.</p>
                ) : (
                  c.followUps.map((f) => (
                    <div key={f.id} className="relative">
                      <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-primary/15" />
                      <p className="text-sm">{f.note}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {f.followUpAt
                          ? `Due ${new Date(f.followUpAt).toLocaleDateString()} · `
                          : ""}
                        {f.createdAt ? new Date(f.createdAt).toLocaleString() : ""}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </GlassCard>

            <GlassCard hover={false} className="overflow-hidden">
              <div className="border-b border-border/70 px-5 py-4">
                <h2 className="text-sm font-semibold">Recent challans</h2>
              </div>
              {!c.challans?.length ? (
                <EmptyState title="No challans for this customer" />
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-surface-2/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-5 py-2.5 text-left font-semibold">Challan</th>
                      <th className="px-5 py-2.5 text-left font-semibold">Status</th>
                      <th className="px-5 py-2.5 text-right font-semibold">Qty</th>
                      <th className="px-5 py-2.5 text-right font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.challans.map((ch) => (
                      <tr
                        key={ch.id}
                        className="border-t border-border/60 transition-colors hover:bg-surface-2/50"
                      >
                        <td className="px-5 py-3 font-medium">
                          <Link
                            to="/challans/$id"
                            params={{ id: ch.id }}
                            className="hover:text-primary hover:underline"
                          >
                            {ch.challanNumber}
                          </Link>
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={ch.status} />
                        </td>
                        <td className="px-5 py-3 text-right tabular-nums">{ch.totalQuantity}</td>
                        <td className="px-5 py-3 text-right text-muted-foreground">
                          {ch.createdAt ? new Date(ch.createdAt).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </GlassCard>
          </div>
        </div>
      )}
    </AppShell>
  );
}
