import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { GlassCard } from "@/components/ui-kit";
import { Field, inputCls } from "@/components/customer-form";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import type { Challan, Customer, Paged, Product } from "@/lib/types";

export const Route = createFileRoute("/challans/new")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "New challan — Dragonstone Grid" },
      { name: "description", content: "Create a new delivery challan." },
      { property: "og:title", content: "New challan — Dragonstone Grid" },
      {
        property: "og:description",
        content: "Create a delivery challan with snapshotted line items.",
      },
    ],
  }),
  component: NewChallanPage,
});

type Line = { productId: string; quantity: string };

function NewChallanPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const allowed = can.createChallan(user?.role);
  const [customerId, setCustomerId] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [confirmNow, setConfirmNow] = useState(false);
  const [lines, setLines] = useState<Line[]>([{ productId: "", quantity: "1" }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && !allowed) navigate({ to: "/challans", replace: true });
  }, [user, allowed, navigate]);

  const customers = useQuery({
    queryKey: ["customers", "select", customerSearch],
    queryFn: async () =>
      (
        await api.get<Paged<Customer>>(
          `/customers?page=1&limit=50${customerSearch ? `&search=${encodeURIComponent(customerSearch)}` : ""}`,
        )
      ).data.data,
  });

  const products = useQuery({
    queryKey: ["products", "select", productSearch],
    queryFn: async () =>
      (
        await api.get<Paged<Product>>(
          `/products?page=1&limit=50${productSearch ? `&search=${encodeURIComponent(productSearch)}` : ""}`,
        )
      ).data.data,
  });

  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    (products.data ?? []).forEach((p) => m.set(p.id, p));
    return m;
  }, [products.data]);

  const total = lines.reduce((sum, l) => {
    const p = productMap.get(l.productId);
    return sum + (p ? Number(p.unitPrice) * (Number(l.quantity) || 0) : 0);
  }, 0);
  const totalQty = lines.reduce((s, l) => s + (Number(l.quantity) || 0), 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId) {
      toast.error("Select a customer");
      return;
    }
    const items = lines
      .filter((l) => l.productId && Number(l.quantity) > 0)
      .map((l) => ({ productId: l.productId, quantity: Number(l.quantity) }));
    if (!items.length) {
      toast.error("Add at least one line item");
      return;
    }
    setSaving(true);
    try {
      const res = (
        await api.post("/challans", {
          customerId,
          status: confirmNow ? "CONFIRMED" : "DRAFT",
          items,
        })
      ).data as { data?: Challan } & Challan;
      const created = res.data ?? res;
      toast.success(confirmNow ? "Challan created and confirmed" : "Draft challan created");
      navigate(
        created?.id ? { to: "/challans/$id", params: { id: created.id } } : { to: "/challans" },
      );
    } catch (err) {
      toast.error(apiError(err, "Could not create challan"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="New challan"
      breadcrumbs={[{ label: "Challans", to: "/challans" }, { label: "New" }]}
    >
      {!allowed ? null : (
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
          <GlassCard hover={false} className="space-y-4 p-6 lg:col-span-1">
            <h2 className="text-sm font-semibold">Customer</h2>
            <Field label="Search">
              <input
                className={inputCls}
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search by name or mobile…"
              />
            </Field>
            <Field label="Select customer *">
              <select
                className={inputCls}
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">— Choose —</option>
                {(customers.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.mobile}
                  </option>
                ))}
              </select>
            </Field>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
              <input
                type="checkbox"
                checked={confirmNow}
                onChange={(e) => setConfirmNow(e.target.checked)}
                className="mt-0.5 accent-[var(--primary)]"
              />
              <span className="text-xs">
                <span className="block font-semibold text-foreground">Create &amp; confirm now</span>
                <span className="text-muted-foreground">
                  Confirming deducts stock immediately. Leave off to save as draft.
                </span>
              </span>
            </label>

            <div className="rounded-lg border border-border/70 p-4 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Total quantity</span>
                <span className="tabular-nums text-foreground">{totalQty}</span>
              </div>
              <div className="mt-2 flex justify-between text-base font-semibold">
                <span>Estimated value</span>
                <span className="tabular-nums text-primary">{total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {confirmNow ? "Create & confirm" : "Save as draft"}
            </button>
          </GlassCard>

          <GlassCard hover={false} className="p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Line items</h2>
              <input
                className={`${inputCls} w-56`}
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products…"
              />
            </div>

            <div className="mt-4 space-y-3">
              {lines.map((line, i) => {
                const p = productMap.get(line.productId);
                const lineTotal = p ? Number(p.unitPrice) * (Number(line.quantity) || 0) : 0;
                return (
                  <div
                    key={i}
                    className="grid items-end gap-3 rounded-lg border border-border/70 p-3 md:grid-cols-[1fr_110px_110px_40px]"
                  >
                    <Field label="Product">
                      <select
                        className={inputCls}
                        value={line.productId}
                        onChange={(e) =>
                          setLines((ls) =>
                            ls.map((l, idx) =>
                              idx === i ? { ...l, productId: e.target.value } : l,
                            ),
                          )
                        }
                      >
                        <option value="">— Choose —</option>
                        {(products.data ?? []).map((prod) => (
                          <option key={prod.id} value={prod.id}>
                            {prod.name} · {prod.sku} (stock {prod.currentStock})
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Quantity">
                      <input
                        type="number"
                        min="1"
                        className={inputCls}
                        value={line.quantity}
                        onChange={(e) =>
                          setLines((ls) =>
                            ls.map((l, idx) =>
                              idx === i ? { ...l, quantity: e.target.value } : l,
                            ),
                          )
                        }
                      />
                    </Field>
                    <div className="pb-2 text-right text-sm tabular-nums">
                      {lineTotal.toFixed(2)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}
                      disabled={lines.length === 1}
                      className="mb-1 flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:opacity-40"
                      aria-label="Remove line"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setLines((ls) => [...ls, { productId: "", quantity: "1" }])}
              className="mt-4 flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Plus className="h-3.5 w-3.5" /> Add line
            </button>
          </GlassCard>
        </form>
      )}
    </AppShell>
  );
}
