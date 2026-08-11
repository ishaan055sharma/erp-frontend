import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { CustomerForm } from "@/components/customer-form";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";

export const Route = createFileRoute("/customers/new")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "New customer — Dragonstone Grid" },
      { name: "description", content: "Add a new customer to your database." },
      { property: "og:title", content: "New customer — Dragonstone Grid" },
      { property: "og:description", content: "Create a new customer record." },
    ],
  }),
  component: NewCustomerPage,
});

function NewCustomerPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const allowed = can.manageCustomers(user?.role);

  useEffect(() => {
    if (user && !allowed) navigate({ to: "/customers", replace: true });
  }, [user, allowed, navigate]);

  return (
    <AppShell
      title="New customer"
      breadcrumbs={[{ label: "Customers", to: "/customers" }, { label: "New" }]}
    >
      {allowed ? <CustomerForm /> : null}
    </AppShell>
  );
}
