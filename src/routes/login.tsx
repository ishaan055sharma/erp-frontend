import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Boxes, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { apiError } from "@/lib/api";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — Dragonstone Grid" },
      { name: "description", content: "Sign in to the Dragonstone Grid operations console." },
      { property: "og:title", content: "Sign in — Dragonstone Grid" },
      {
        property: "og:description",
        content: "Sign in to the Dragonstone Grid operations console.",
      },
    ],
  }),
  component: LoginPage,
});

function Cube() {
  const faces = [
    "translateZ(70px)",
    "rotateY(180deg) translateZ(70px)",
    "rotateY(90deg) translateZ(70px)",
    "rotateY(-90deg) translateZ(70px)",
    "rotateX(90deg) translateZ(70px)",
    "rotateX(-90deg) translateZ(70px)",
  ];
  return (
    <div
      className="relative h-[140px] w-[140px]"
      style={{ transformStyle: "preserve-3d", animation: "spin-y 18s linear infinite" }}
    >
      {faces.map((t) => (
        <div
          key={t}
          className="absolute inset-0 rounded-xl border border-primary/40 bg-primary/8 backdrop-blur-sm"
          style={{
            transform: t,
            boxShadow: "0 0 60px -12px color-mix(in oklab, var(--primary) 60%, transparent)",
          }}
        />
      ))}
    </div>
  );
}

function LoginPage() {
  const { login, user, ready } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (ready && user) navigate({ to: "/", replace: true });
  }, [ready, user, navigate]);

  async function quickLogin(testEmail: string) {
    setLoading(true);
    try {
      await login(testEmail, "Password123!");
      toast.success("Welcome back");
      navigate({ to: "/", replace: true });
    } catch (err) {
      toast.error(apiError(err, "Unable to sign in"));
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Email and password are required");
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back");
      navigate({ to: "/", replace: true });
    } catch (err) {
      toast.error(apiError(err, "Unable to sign in"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="aurora grid min-h-screen bg-background text-foreground lg:grid-cols-2"
      onMouseMove={(e) =>
        setTilt({
          x: (e.clientY / window.innerHeight - 0.5) * -14,
          y: (e.clientX / window.innerWidth - 0.5) * 18,
        })
      }
    >
      <div className="relative hidden items-center justify-center overflow-hidden border-r border-border/60 lg:flex">
        <div
          className="flex flex-col items-center gap-14"
          style={{
            perspective: "900px",
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            transition: "transform 200ms ease-out",
          }}
        >
          <Cube />
          <div className="max-w-sm text-center">
            <h2 className="text-2xl font-semibold tracking-tight">
              Everything your operation runs on
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Customers, inventory and delivery challans in one fast, auditable console.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-16">
        <div className="glass w-full max-w-sm rounded-2xl p-8">
          <div className="mb-8 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight">Dragonstone Grid</p>
              <p className="text-[11px] text-muted-foreground">Sign in to continue</p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-input bg-background/40 px-3 py-2 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
                placeholder="you@company.com"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-medium text-muted-foreground">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-input bg-background/40 px-3 py-2 text-sm outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Sign in
            </button>
          </form>

          {import.meta.env.DEV && (
            <div className="mt-6 pt-4 border-t border-border/60 space-y-3">
              <p className="text-xs text-muted-foreground text-center font-medium">Quick test login</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin("admin@erp.test")}
                  className="w-full rounded-lg border border-input bg-background/40 hover:bg-accent/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors disabled:opacity-60"
                >
                  Admin
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin("sales@erp.test")}
                  className="w-full rounded-lg border border-input bg-background/40 hover:bg-accent/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors disabled:opacity-60"
                >
                  Sales
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin("warehouse@erp.test")}
                  className="w-full rounded-lg border border-input bg-background/40 hover:bg-accent/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors disabled:opacity-60"
                >
                  Warehouse
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin("accounts@erp.test")}
                  className="w-full rounded-lg border border-input bg-background/40 hover:bg-accent/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors disabled:opacity-60"
                >
                  Accounts
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
