import {
  CheckCircle2,
  Clock,
  FileCheck2,
  Globe,
  Lock,
  Scale,
  ShieldCheck,
} from "lucide-react";

const BANNER_ITEMS = [
  { label: "UTC-Synced Check-In & Check-Out", icon: Clock },
  { label: "Timezone-Aware Attendance Policy", icon: Globe },
  { label: "Automated Working Hours Engine", icon: CheckCircle2 },
  { label: "Admin · HR · Employee RBAC", icon: ShieldCheck },
  { label: "Audit-Logged Manual Corrections", icon: FileCheck2 },
  { label: "Leave Balances & Approval Queues", icon: Scale },
  { label: "HttpOnly Cookie & Rate-Limited Security", icon: Lock },
] as const;

function MarqueeTrack({ hidden = false }: { hidden?: boolean }) {
  return (
    <div
      className="flex shrink-0 items-center gap-4 pr-4 sm:gap-6 sm:pr-6"
      aria-hidden={hidden}
    >
      {BANNER_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs font-medium tracking-wide text-slate-200 transition-colors hover:border-amber-400/40 hover:bg-white/[0.09] sm:text-sm"
          >
            <Icon
              className="h-3.5 w-3.5 shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">{item.label}</span>
            <span
              className="ml-1 h-1.5 w-1.5 rounded-full bg-accent-orange"
              aria-hidden="true"
            />
          </div>
        );
      })}
    </div>
  );
}

export function BannerMarquee() {
  return (
    <section
      aria-label="AttendEase platform highlights banner"
      className="relative overflow-hidden border-y border-stone-800/80 bg-editorial-dark py-4 text-white"
    >
      <div
        className="sunset-dark-glow pointer-events-none absolute inset-0 opacity-60"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-editorial-dark to-transparent sm:w-24"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-editorial-dark to-transparent sm:w-24"
        aria-hidden="true"
      />

      <div
        className="relative attendease-marquee-track"
        style={{ animation: "attendease-marquee 20s linear infinite" }}
      >
        <MarqueeTrack />
        <MarqueeTrack hidden />
      </div>
    </section>
  );
}
