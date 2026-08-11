import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { ProductForm } from "@/components/product-form";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";

export const Route = createFileRoute("/products/new")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "New product — Dragonstone Grid" },
      { name: "description", content: "Add a new product to inventory." },
      { property: "og:title", content: "New product — Dragonstone Grid" },
      { property: "og:description", content: "Add a product to the inventory catalog." },
    ],
  }),
  component: NewProductPage,
});

function NewProductPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const allowed = can.manageProducts(user?.role);

  useEffect(() => {
    if (user && !allowed) navigate({ to: "/products", replace: true });
  }, [user, allowed, navigate]);

  return (
    <AppShell
      title="New product"
      breadcrumbs={[{ label: "Products", to: "/products" }, { label: "New" }]}
    >
      {allowed ? <ProductForm /> : null}
    </AppShell>
  );
}
