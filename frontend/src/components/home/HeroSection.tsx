import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { HeroInteractiveShowcase } from "@/components/home/HeroInteractiveShowcase";
import { Reveal } from "@/components/shared/Reveal";
import { siteConfig } from "@/config/site";

const HERO_HIGHLIGHTS: readonly string[] = [
  "Role-Based Dashboards (Admin, HR, Employee)",
  "Automated Working Hours & Leave Balances",
  "Secure Invite-Only Account Onboarding",
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-stone-200/80 bg-editorial-warm">
      {/* Warm IDENTIA-inspired sunset radial glow */}
      <div
        className="sunset-mesh-glow pointer-events-none absolute -top-24 right-[-14%] h-[480px] w-[520px] rounded-full opacity-85 blur-2xl sm:h-[580px] sm:w-[760px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(16,24,40,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,24,40,0.035)_1px,transparent_1px)] bg-[size:44px_44px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-10 lg:px-8">
        {/* Clean minimalist brand strip (without full navbar) */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 transition-opacity hover:opacity-85"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-editorial-dark text-white shadow-sm">
              <Clock className="h-4.5 w-4.5 text-amber-400" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-editorial-dark">
              {siteConfig.name}
            </span>
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300/90 bg-white/85 px-4 py-2 text-xs font-semibold text-editorial-dark shadow-xs backdrop-blur-sm transition-all duration-200 hover:border-editorial-dark hover:bg-editorial-dark hover:text-white"
          >
            Sign In
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Main Hero Split Layout */}
        <div className="mt-12 grid items-center gap-12 lg:mt-16 lg:grid-cols-12 lg:gap-10">
          <Reveal className="lg:col-span-7" delayMs={40}>
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200/90 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-accent-orange shadow-xs backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Enterprise Workforce &amp; Attendance Platform
            </div>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-editorial-dark sm:text-5xl sm:leading-[1.08] lg:text-[56px]">
              Smarter Attendance.{" "}
              <span className="bg-gradient-to-r from-editorial-dark via-orange-700 to-amber-600 bg-clip-text text-transparent">
                Better Workforce Management.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
              Streamline daily check-ins, automate working hours calculations,
              and manage leave approvals across your organization from one
              clean, role-based platform.
            </p>

            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-editorial-dark px-7 py-3.5 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-stone-800 hover:shadow-lg"
              >
                Get Started
                <ArrowRight className="h-4 w-4 text-amber-400" aria-hidden="true" />
              </Link>

              <a
                href="#features"
                className="inline-flex items-center justify-center rounded-full border border-stone-300 bg-white/90 px-7 py-3.5 text-sm font-semibold text-editorial-dark backdrop-blur-sm transition-all duration-200 hover:border-stone-400 hover:bg-white"
              >
                Explore Features
              </a>
            </div>

            <ul className="mt-9 grid gap-2.5 sm:grid-cols-3 sm:gap-4">
              {HERO_HIGHLIGHTS.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-start gap-2 rounded-xl border border-stone-200/80 bg-white/75 px-3.5 py-2.5 text-xs font-medium leading-5 text-editorial-dark backdrop-blur-xs"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent-orange"
                    aria-hidden="true"
                  />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Interactive Role-Switchable Geometric Showcase */}
          <Reveal className="lg:col-span-5" delayMs={160} variant="scale">
            <HeroInteractiveShowcase />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
