import type { LucideIcon } from "lucide-react";
import { FileCheck2, LayoutGrid, Lock, Zap } from "lucide-react";
import { SectionHeading } from "@/components/home/SectionHeading";

interface BenefitItem {
  title: string;
  description: string;
  icon: LucideIcon;
}

const BENEFITS: readonly BenefitItem[] = [
  {
    title: "Security-First Architecture",
    description:
      "Built with HttpOnly cookie JWT sessions, bcrypt password hashing, rate limiting, and database-verified RBAC on every request.",
    icon: Lock,
  },
  {
    title: "Zero Spreadsheet Overhead",
    description:
      "Eliminates manual working-hour math and error-prone leave balance sheets with automated, consistent calculations.",
    icon: Zap,
  },
  {
    title: "Consistent Enterprise UI",
    description:
      "Clean, responsive layouts keep Admin, HR, and Employee workflows intuitive across desktop, tablet, and mobile devices.",
    icon: LayoutGrid,
  },
  {
    title: "Full Operational Traceability",
    description:
      "Timestamped attendance records, notification updates, and audit logs give leadership clear visibility into every action.",
    icon: FileCheck2,
  },
];

export function BenefitsSection() {
  return (
    <section
      id="benefits"
      className="scroll-mt-20 border-t border-border bg-surface py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why Choose AttendEase"
          title="Designed for accuracy, clarity, and security"
          description="Every workflow is engineered to reduce administrative friction while keeping workforce records dependable."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <article
                key={benefit.title}
                className="flex gap-4 rounded-xl border border-border bg-background p-6 transition-shadow duration-200 hover:shadow-sm"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface text-primary shadow-xs ring-1 ring-border">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    {benefit.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted">
                    {benefit.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
