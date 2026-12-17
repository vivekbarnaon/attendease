import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

interface AdminStatCardProps {
  label: string;
  value: string | number;
  helperText: string;
  icon: LucideIcon;
  tone?: "blue" | "emerald" | "slate" | "amber";
}

const TONE_STYLES: Record<NonNullable<AdminStatCardProps["tone"]>, string> = {
  blue: "bg-orange-50 text-accent-orange ring-1 ring-orange-200/70",
  emerald: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60",
  slate: "bg-stone-100 text-foreground ring-1 ring-stone-200",
  amber: "bg-amber-50 text-amber-600 ring-1 ring-amber-200/70",
};

export function AdminStatCard({
  label,
  value,
  helperText,
  icon: Icon,
  tone = "blue",
}: AdminStatCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300/80 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
            TONE_STYLES[tone]
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">{helperText}</p>
    </article>
  );
}
