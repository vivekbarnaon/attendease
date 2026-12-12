import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";

const HERO_HIGHLIGHTS: readonly string[] = [
  "Role-Based Dashboards (Admin, HR, Employee)",
  "Automated Working Hours & Leave Balances",
  "Secure Invite-Only Account Onboarding",
];

export function HeroSection() {
  return (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 md:py-24 lg:px-8">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white shadow-xs">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xl font-bold tracking-tight text-foreground">
            {siteConfig.name}
          </span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-primary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Enterprise Workforce &amp; Attendance Platform
        </div>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.15]">
          Smarter Attendance. Better Workforce Management.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
          Streamline daily check-ins, automate working hours calculations, and
          manage leave approvals across your organization from one clean,
          role-based platform.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover sm:w-auto"
          >
            Get Started
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <a
            href="#features"
            className="inline-flex w-full items-center justify-center rounded-lg border border-border bg-surface px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-slate-50 sm:w-auto"
          >
            Explore Features
          </a>
        </div>

        <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {HERO_HIGHLIGHTS.map((highlight) => (
            <li
              key={highlight}
              className="flex items-center gap-2 text-sm text-muted"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
