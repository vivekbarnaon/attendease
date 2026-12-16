import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  CalendarCheck,
  Clock,
  Scale,
  Timer,
} from "lucide-react";
import { SectionHeading } from "@/components/home/SectionHeading";
import { Reveal } from "@/components/shared/Reveal";

interface FeatureItem {
  code: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const FEATURES: readonly FeatureItem[] = [
  {
    code: "01",
    title: "Check-In & Check-Out",
    description:
      "Employees and HR mark daily attendance with accurate timestamps and clear shift completion status.",
    icon: Clock,
  },
  {
    code: "02",
    title: "Working Hours Calculation",
    description:
      "Automatically computes daily worked duration, overtime, and monthly totals without manual spreadsheets.",
    icon: Timer,
  },
  {
    code: "03",
    title: "Leave Application & Approval",
    description:
      "Submit leave requests in seconds with real-time approval status updates and structured HR review queues.",
    icon: CalendarCheck,
  },
  {
    code: "04",
    title: "Leave Balance & Deductions",
    description:
      "Tracks remaining paid, sick, and casual leave quotas with accurate deductions when requests are approved.",
    icon: Scale,
  },
  {
    code: "05",
    title: "Department & Employee Directory",
    description:
      "Organize teams by department and designation while onboarding staff securely via email setup invitations.",
    icon: Building2,
  },
  {
    code: "06",
    title: "Workforce Reports & Audit Logs",
    description:
      "Monitor attendance trends, export team summaries, and maintain traceable audit logs for system accountability.",
    icon: BarChart3,
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="relative scroll-mt-16 overflow-x-clip bg-surface py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="focus">
          <SectionHeading
            eyebrow="Core Features"
            title="Everything needed for reliable workforce operations"
            description="Purpose-built modules that replace fragmented spreadsheets with accurate attendance, leave, and reporting workflows."
          />
        </Reveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            // Diagonal wave stagger: column offset + row offset
            const colDelay = (index % 3) * 85;
            const rowDelay = Math.floor(index / 3) * 110;
            return (
              <Reveal
                key={feature.title}
                delayMs={colDelay + rowDelay}
                variant="focus"
              >
                <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-editorial-warm/60 p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-orange-300 hover:bg-white hover:shadow-[0_20px_44px_-22px_rgba(234,88,12,0.3)]">
                  <div
                    className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gradient-to-br from-amber-300/25 via-orange-400/15 to-transparent opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100"
                    aria-hidden="true"
                  />

                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-editorial-dark text-amber-400 transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-stone-400 transition-colors duration-300 group-hover:text-accent-orange">
                        {feature.code}
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-semibold tracking-tight text-editorial-dark">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {feature.description}
                    </p>
                  </div>

                  <div
                    className="relative mt-6 h-0.5 w-10 rounded-full bg-stone-200 transition-all duration-300 group-hover:w-24 group-hover:bg-gradient-to-r group-hover:from-accent-orange group-hover:to-amber-400"
                    aria-hidden="true"
                  />
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
