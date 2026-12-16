import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

interface AdminStatCardProps {
  label: string;
  value: number;
  helperText: string;
  icon: LucideIcon;
  tone?: "blue" | "emerald" | "slate" | "amber";
}

const TONE_STYLES: Record<NonNullable<AdminStatCardProps["tone"]>, string> = {
  blue: "bg-blue-50 text-primary",
  emerald: "bg-emerald-50 text-emerald-600",
  slate: "bg-slate-100 text-foreground",
  amber: "bg-amber-50 text-amber-600",
};

export function AdminStatCard({
  label,
  value,
  helperText,
  icon: Icon,
  tone = "blue",
}: AdminStatCardProps) {
  return (
    <article className="rounded-xl border border-border bg-surface p-5 shadow-xs transition-shadow duration-200 hover:shadow-sm">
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
