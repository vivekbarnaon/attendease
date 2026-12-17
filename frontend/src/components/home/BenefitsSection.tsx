import type { LucideIcon } from "lucide-react";
import { FileCheck2, LayoutGrid, Lock, Zap } from "lucide-react";
import { SectionHeading } from "@/components/home/SectionHeading";
import { Reveal } from "@/components/shared/Reveal";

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
      className="scroll-mt-16 overflow-x-clip bg-surface py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
          <Reveal className="lg:col-span-5" variant="slide-left">
            <SectionHeading
              align="left"
              eyebrow="Why Choose AttendEase"
              title="Designed for accuracy, clarity, and security"
              description="Every workflow is engineered to reduce administrative friction while keeping workforce records dependable across every team."
            />
          </Reveal>

          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {BENEFITS.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <Reveal
                  key={benefit.title}
                  delayMs={index * 95}
                  variant="focus"
                >
                  <article className="group flex h-full flex-col rounded-2xl border border-stone-200 bg-editorial-warm/55 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:bg-white hover:shadow-md">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-accent-orange shadow-xs ring-1 ring-stone-200 transition-all duration-300 group-hover:rotate-3 group-hover:bg-editorial-dark group-hover:text-amber-400 group-hover:ring-editorial-dark">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold tracking-tight text-editorial-dark">
                      {benefit.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {benefit.description}
                    </p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
