import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { CustomerForm } from "@/components/customer-form";
import { EmptyState, GlassCard, SkeletonRows } from "@/components/ui-kit";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import type { Customer } from "@/lib/types";

export const Route = createFileRoute("/customers/$id/edit")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Edit customer — Dragonstone Grid" },
      { name: "description", content: "Update customer details." },
      { property: "og:title", content: "Edit customer — Dragonstone Grid" },
      { property: "og:description", content: "Update customer details and status." },
    ],
  }),
  component: EditCustomerPage,
});

function EditCustomerPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const allowed = can.manageCustomers(user?.role);

  useEffect(() => {
    if (user && !allowed) navigate({ to: "/customers/$id", params: { id }, replace: true });
  }, [user, allowed, id, navigate]);

  const query = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => {
      const d = (await api.get(`/customers/${id}`)).data as { data?: Customer } & Customer;
      return d.data ?? d;
    },
  });

  return (
    <AppShell
      title="Edit customer"
      breadcrumbs={[{ label: "Customers", to: "/customers" }, { label: "Edit" }]}
    >
      {query.isLoading ? (
        <GlassCard hover={false}>
          <SkeletonRows rows={6} cols={2} />
        </GlassCard>
      ) : query.isError || !query.data ? (
        <GlassCard hover={false}>
          <EmptyState title="Couldn't load customer" hint={apiError(query.error)} />
        </GlassCard>
      ) : allowed ? (
        <CustomerForm existing={query.data} />
      ) : null}
    </AppShell>
  );
}
