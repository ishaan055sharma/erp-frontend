import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { ProductForm } from "@/components/product-form";
import { EmptyState, GlassCard, SkeletonRows } from "@/components/ui-kit";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import type { Product } from "@/lib/types";

export const Route = createFileRoute("/products/$id/edit")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Edit product — Dragonstone Grid" },
      { name: "description", content: "Update product details." },
      { property: "og:title", content: "Edit product — Dragonstone Grid" },
      { property: "og:description", content: "Update product catalog details." },
    ],
  }),
  component: EditProductPage,
});

function EditProductPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const allowed = can.manageProducts(user?.role);

  useEffect(() => {
    if (user && !allowed) navigate({ to: "/products/$id", params: { id }, replace: true });
  }, [user, allowed, id, navigate]);

  const query = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const d = (await api.get(`/products/${id}`)).data as { data?: Product } & Product;
      return d.data ?? d;
    },
  });

  return (
    <AppShell
      title="Edit product"
      breadcrumbs={[{ label: "Products", to: "/products" }, { label: "Edit" }]}
    >
      {query.isLoading ? (
        <GlassCard hover={false}>
          <SkeletonRows rows={5} cols={2} />
        </GlassCard>
      ) : query.isError || !query.data ? (
        <GlassCard hover={false}>
          <EmptyState title="Couldn't load product" hint={apiError(query.error)} />
        </GlassCard>
      ) : allowed ? (
        <ProductForm existing={query.data} />
      ) : null}
    </AppShell>
  );
}
