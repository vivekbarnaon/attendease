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

interface FeatureItem {
  title: string;
  description: string;
  icon: LucideIcon;
}

const FEATURES: readonly FeatureItem[] = [
  {
    title: "Check-In & Check-Out",
    description:
      "Employees and HR mark daily attendance with accurate timestamps and clear shift completion status.",
    icon: Clock,
  },
  {
    title: "Working Hours Calculation",
    description:
      "Automatically computes daily worked duration, overtime, and monthly totals without manual spreadsheets.",
    icon: Timer,
  },
  {
    title: "Leave Application & Approval",
    description:
      "Submit leave requests in seconds with real-time approval status updates and structured HR review queues.",
    icon: CalendarCheck,
  },
  {
    title: "Leave Balance & Deductions",
    description:
      "Tracks remaining paid, sick, and casual leave quotas with accurate deductions when requests are approved.",
    icon: Scale,
  },
  {
    title: "Department & Employee Directory",
    description:
      "Organize teams by department and designation while onboarding staff securely via email setup invitations.",
    icon: Building2,
  },
  {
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
      className="scroll-mt-20 bg-background py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Core Features"
          title="Everything needed for reliable workforce operations"
          description="Purpose-built modules that replace fragmented spreadsheets with accurate attendance, leave, and reporting workflows."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="rounded-xl border border-border bg-surface p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
