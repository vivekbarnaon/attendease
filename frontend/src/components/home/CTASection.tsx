import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/shared/Reveal";

export function CTASection() {
  return (
    <section className="bg-editorial-warm py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="scale">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-editorial-dark px-6 py-14 text-center shadow-2xl sm:px-14 sm:py-20">
            <div
              className="sunset-mesh-glow pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-75 blur-2xl"
              aria-hidden="true"
            />
            <div
              className="sunset-dark-glow pointer-events-none absolute inset-0"
              aria-hidden="true"
            />

            <div className="relative">
              <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                Get Started Today
              </span>
              <h2 className="mx-auto mt-4 max-w-2xl text-2xl font-bold tracking-tight text-white sm:text-4xl sm:leading-[1.15]">
                Ready to simplify attendance and leave management?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-300">
                Access your AttendEase workspace to track daily check-ins,
                monitor working hours, and manage team leave requests in one
                place.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-editorial-dark shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-50 sm:w-auto"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4 text-accent-orange" aria-hidden="true" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex w-full items-center justify-center rounded-full border border-white/20 bg-white/[0.06] px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition-all duration-200 hover:bg-white/[0.12] sm:w-auto"
                >
                  Explore Features
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
