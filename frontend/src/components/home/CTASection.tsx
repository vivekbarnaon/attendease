import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CTASection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-primary px-6 py-12 text-center shadow-md sm:px-12 sm:py-16">
          <h2 className="mx-auto max-w-2xl text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Ready to simplify attendance and leave management?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-blue-100">
            Access your AttendEase workspace to track daily check-ins, monitor
            working hours, and manage team leave requests in one place.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-surface px-6 py-3 text-sm font-semibold text-primary shadow-xs transition-colors hover:bg-blue-50 sm:w-auto"
            >
              Get Started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#features"
              className="inline-flex w-full items-center justify-center rounded-lg border border-blue-400 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover sm:w-auto"
            >
              Explore Features
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
