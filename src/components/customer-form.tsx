import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { api, apiError } from "@/lib/api";
import type { Customer, CustomerStatus, CustomerType } from "@/lib/types";
import { GlassCard } from "@/components/ui-kit";

export const inputCls =
  "w-full rounded-lg border border-input bg-background/40 px-3 py-2 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20";

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
      {error ? <p className="text-[11px] text-destructive">{error}</p> : null}
    </div>
  );
}

type FormState = {
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber: string;
  customerType: CustomerType;
  address: string;
  status: CustomerStatus;
  followUpDate: string;
  notes: string;
};

export function CustomerForm({ existing }: { existing?: Customer }) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<FormState>({
    name: existing?.name ?? "",
    mobile: existing?.mobile ?? "",
    email: existing?.email ?? "",
    businessName: existing?.businessName ?? "",
    gstNumber: existing?.gstNumber ?? "",
    customerType: existing?.customerType ?? "RETAIL",
    address: existing?.address ?? "",
    status: existing?.status ?? "LEAD",
    followUpDate: existing?.followUpDate ? existing.followUpDate.slice(0, 10) : "",
    notes: existing?.notes ?? "",
  });

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function validate() {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e["name"] = "Name must be at least 2 characters";
    if (form.mobile.trim().length < 7) e["mobile"] = "Mobile must be at least 7 characters";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e["email"] = "Enter a valid email address";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      email: form.email || undefined,
      businessName: form.businessName || undefined,
      gstNumber: form.gstNumber || undefined,
      customerType: form.customerType,
      address: form.address || undefined,
      status: form.status,
      followUpDate: form.followUpDate || undefined,
      notes: form.notes || undefined,
    };
    try {
      if (existing) {
        await api.put(`/customers/${existing.id}`, payload);
        toast.success("Customer updated");
        navigate({ to: "/customers/$id", params: { id: existing.id } });
      } else {
        const res = await api.post<Customer | { data: Customer }>("/customers", payload);
        const created = (res.data as { data?: Customer }).data ?? (res.data as Customer);
        toast.success("Customer created");
        navigate(
          created?.id ? { to: "/customers/$id", params: { id: created.id } } : { to: "/customers" },
        );
      }
    } catch (err) {
      toast.error(apiError(err, "Could not save customer"));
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
        <Field label="Mobile *" error={errors["mobile"]}>
          <input
            className={inputCls}
            value={form.mobile}
            onChange={(e) => set("mobile", e.target.value)}
          />
        </Field>
        <Field label="Email" error={errors["email"]}>
          <input
            className={inputCls}
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </Field>
        <Field label="Business name">
          <input
            className={inputCls}
            value={form.businessName}
            onChange={(e) => set("businessName", e.target.value)}
          />
        </Field>
        <Field label="GST number">
          <input
            className={inputCls}
            value={form.gstNumber}
            onChange={(e) => set("gstNumber", e.target.value)}
          />
        </Field>
        <Field label="Customer type">
          <select
            className={inputCls}
            value={form.customerType}
            onChange={(e) => set("customerType", e.target.value)}
          >
            <option value="RETAIL">RETAIL</option>
            <option value="WHOLESALE">WHOLESALE</option>
            <option value="DISTRIBUTOR">DISTRIBUTOR</option>
          </select>
        </Field>
        <Field label="Status">
          <select
            className={inputCls}
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="LEAD">LEAD</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </Field>
        <Field label="Follow-up date">
          <input
            type="date"
            className={inputCls}
            value={form.followUpDate}
            onChange={(e) => set("followUpDate", e.target.value)}
          />
        </Field>
        <div className="md:col-span-2">
          <Field label="Address">
            <textarea
              rows={2}
              className={inputCls}
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
            />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="Notes">
            <textarea
              rows={3}
              className={inputCls}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          </Field>
        </div>
        <div className="md:col-span-2 flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => navigate({ to: "/customers" })}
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
            {existing ? "Save changes" : "Create customer"}
          </button>
        </div>
      </form>
    </GlassCard>
  );
}
