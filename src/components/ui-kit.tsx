import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ChallanStatus, CustomerStatus } from "@/lib/types";

export function GlassCard({
  className,
  children,
  hover = true,
}: {
  className?: string;
  children: ReactNode;
  hover?: boolean;
}) {
  return (
    <div className={cn("glass rounded-2xl", hover && "glass-hover", className)}>{children}</div>
  );
}

export function StatusBadge({ status }: { status: CustomerStatus | ChallanStatus | string }) {
  const map: Record<string, string> = {
    LEAD: "bg-warning/12 text-warning ring-warning/30",
    ACTIVE: "bg-success/12 text-success ring-success/30",
    INACTIVE: "bg-muted text-muted-foreground ring-border",
    DRAFT: "bg-muted text-muted-foreground ring-border",
    CONFIRMED: "bg-success/12 text-success ring-success/30",
    CANCELLED: "bg-destructive/12 text-destructive ring-destructive/30",
    RETAIL: "bg-primary/10 text-primary ring-primary/25",
    WHOLESALE: "bg-chart-5/15 text-chart-5 ring-chart-5/30",
    DISTRIBUTOR: "bg-success/10 text-success ring-success/25",
    IN: "bg-success/12 text-success ring-success/30",
    OUT: "bg-destructive/12 text-destructive ring-destructive/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1",
        map[status] ?? "bg-muted text-muted-foreground ring-border",
      )}
    >
      {status}
    </span>
  );
}

export function CountUp({ value, duration = 900 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    const from = prev.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else prev.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{display.toLocaleString()}</>;
}

export function SkeletonRows({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <div
              key={c}
              className="h-4 animate-pulse rounded bg-muted/70"
              style={{ animationDelay: `${(r * cols + c) * 30}ms` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 px-6 py-16 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SortHeader({
  label,
  active,
  dir,
  onClick,
  className,
}: {
  label: string;
  active: boolean;
  dir: "asc" | "desc";
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 text-left text-[11px] font-semibold uppercase tracking-wider transition-colors",
        active ? "text-primary" : "text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {label}
      <span className="text-[9px]">{active ? (dir === "asc" ? "▲" : "▼") : "↕"}</span>
    </button>
  );
}

export function Pager({
  page,
  totalPages,
  total,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPage: (p: number) => void;
}) {
  return (
    <div className="flex items-center justify-between border-t border-border/70 px-4 py-3 text-xs text-muted-foreground">
      <span>
        Page {page} of {Math.max(1, totalPages)} · {total} records
      </span>
      <div className="flex gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="rounded-md border border-border px-3 py-1 disabled:opacity-40 hover:enabled:border-primary/50 hover:enabled:text-foreground"
        >
          Previous
        </button>
        <button
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className="rounded-md border border-border px-3 py-1 disabled:opacity-40 hover:enabled:border-primary/50 hover:enabled:text-foreground"
        >
          Next
        </button>
      </div>
    </div>
  );
}
