import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { api, apiError } from "@/lib/api";
import { Field, inputCls } from "@/components/customer-form";
import { GlassCard } from "@/components/ui-kit";
import type { Product } from "@/lib/types";

export function ProductForm({ existing }: { existing?: Product }) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    sku: existing?.sku ?? "",
    category: existing?.category ?? "",
    unitPrice: existing ? String(existing.unitPrice) : "0",
    currentStock: existing ? String(existing.currentStock) : "0",
    minStockAlert: existing ? String(existing.minStockAlert) : "0",
    location: existing?.location ?? "",
  });

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.name.trim().length < 2) err["name"] = "Name must be at least 2 characters";
    if (!form.sku.trim()) err["sku"] = "SKU is required";
    if (Number.isNaN(Number(form.unitPrice)) || Number(form.unitPrice) < 0)
      err["unitPrice"] = "Unit price must be a non-negative number";
    if (!Number.isInteger(Number(form.minStockAlert)) || Number(form.minStockAlert) < 0)
      err["minStockAlert"] = "Min stock alert must be a non-negative integer";
    if (!existing && (!Number.isInteger(Number(form.currentStock)) || Number(form.currentStock) < 0))
      err["currentStock"] = "Opening stock must be a non-negative integer";
    setErrors(err);
    if (Object.keys(err).length) return;

    setSaving(true);
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category || undefined,
      unitPrice: Number(form.unitPrice),
      minStockAlert: Number(form.minStockAlert),
      location: form.location || undefined,
    };
    if (!existing) payload["currentStock"] = Number(form.currentStock);

    try {
      if (existing) {
        await api.put(`/products/${existing.id}`, payload);
        toast.success("Product updated");
        navigate({ to: "/products/$id", params: { id: existing.id } });
      } else {
        const res = (await api.post("/products", payload)).data as { data?: Product } & Product;
        const created = res.data ?? res;
        toast.success("Product created");
        navigate(
          created?.id ? { to: "/products/$id", params: { id: created.id } } : { to: "/products" },
        );
      }
    } catch (e2) {
      toast.error(apiError(e2, "Could not save product"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <GlassCard hover={false} className="p-6">
      <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
        <Field label="Name *" error={errors["name"]}>
          <input
            className={inputCls}
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </Field>
        <Field label="SKU *" error={errors["sku"]}>
          <input
            className={inputCls}
            value={form.sku}
            onChange={(e) => set("sku", e.target.value)}
          />
        </Field>
        <Field label="Category">
          <input
            className={inputCls}
            value={form.category}
            onChange={(e) => set("category", e.target.value)}
          />
        </Field>
        <Field label="Unit price *" error={errors["unitPrice"]}>
          <input
            type="number"
            step="0.01"
            min="0"
            className={inputCls}
            value={form.unitPrice}
            onChange={(e) => set("unitPrice", e.target.value)}
          />
        </Field>
        <Field
          label={existing ? "Current stock (managed via stock movements)" : "Opening stock"}
          error={errors["currentStock"]}
        >
          <input
            type="number"
            min="0"
            disabled={!!existing}
            className={`${inputCls} disabled:opacity-50`}
            value={form.currentStock}
            onChange={(e) => set("currentStock", e.target.value)}
          />
        </Field>
        <Field label="Min stock alert" error={errors["minStockAlert"]}>
          <input
            type="number"
            min="0"
            className={inputCls}
            value={form.minStockAlert}
            onChange={(e) => set("minStockAlert", e.target.value)}
          />
        </Field>
        <div className="md:col-span-2">
          <Field label="Location">
            <input
              className={inputCls}
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
            />
          </Field>
        </div>
        <div className="md:col-span-2 flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => navigate({ to: "/products" })}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {existing ? "Save changes" : "Create product"}
          </button>
        </div>
      </form>
    </GlassCard>
  );
}
