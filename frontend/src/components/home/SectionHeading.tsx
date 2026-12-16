import { cn } from "@/lib/cn";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description: string;
  tone?: "light" | "dark";
  align?: "center" | "left";
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  tone = "light",
  align = "center",
}: SectionHeadingProps) {
  const isDark = tone === "dark";

  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-left"
      )}
    >
      <span
        className={cn(
          "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]",
          isDark
            ? "border-amber-400/30 bg-amber-500/10 text-amber-300"
            : "border-orange-200 bg-orange-50/90 text-accent-orange"
        )}
      >
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            isDark ? "bg-amber-400" : "bg-accent-orange"
          )}
          aria-hidden="true"
        />
        {eyebrow}
      </span>

      <h2
        className={cn(
          "mt-4 text-2xl font-bold tracking-tight sm:text-4xl sm:leading-[1.15]",
          isDark ? "text-white" : "text-editorial-dark"
        )}
      >
        {title}
      </h2>

      <p
        className={cn(
          "mt-3.5 text-base leading-7",
          isDark ? "text-slate-300" : "text-muted"
        )}
      >
        {description}
      </p>
    </div>
  );
}
