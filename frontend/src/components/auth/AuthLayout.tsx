import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";

interface AuthLayoutProps {
  children: ReactNode;
}

const PILLARS = [
  {
    step: "01",
    title: "Real-Time Attendance Tracking",
    description: "Server-timestamped check-ins, check-outs, and shift logs.",
  },
  {
    step: "02",
    title: "Simplified Leave Management",
    description: "Automated leave balances and structured approval queues.",
  },
  {
    step: "03",
    title: "Role-Based Workforce Access",
    description: "Database-verified Admin, HR, and Employee permissions.",
  },
] as const;

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen bg-editorial-warm lg:grid-cols-12">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-editorial-dark px-10 py-10 text-white lg:col-span-5 lg:flex xl:px-14">
        {/* Sunset glow & subtle architectural grid */}
        <div
          className="sunset-dark-glow pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:36px_36px]"
          aria-hidden="true"
        />

        {/* Top Bar */}
        <div className="relative flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-white transition-opacity hover:opacity-85"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-editorial-dark shadow-xs">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              {siteConfig.name}
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/30 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </Link>
        </div>

        {/* Center Editorial Headline + Vertical Connected Timeline */}
        <div className="relative my-auto py-10">
          <h1 className="text-3xl font-bold tracking-tight text-white xl:text-4xl xl:leading-[1.12]">
            Welcome to{" "}
            <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-amber-200 bg-clip-text text-transparent">
              AttendEase
            </span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-slate-300 xl:text-base">
            One secure platform for smarter workforce management.
          </p>

          <ol className="relative mt-10 space-y-6 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-gradient-to-b before:from-amber-400/60 before:via-orange-500/40 before:to-transparent">
            {PILLARS.map((item) => (
              <li
                key={item.step}
                className="group relative flex items-start gap-4 pl-1"
              >
                <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-editorial-dark font-mono text-[11px] font-bold text-amber-300 transition-colors duration-200 group-hover:border-amber-300 group-hover:bg-amber-400 group-hover:text-editorial-dark">
                  {item.step}
                </span>
                <div className="pt-0.5">
                  <p className="text-sm font-semibold tracking-tight text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-slate-400">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Minimalist Bottom Trust Dock */}
        <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs backdrop-blur-sm">
          <div className="flex items-center gap-2.5 text-slate-200">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <span className="font-medium">HttpOnly Session · RBAC Active</span>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Online
          </span>
        </div>
      </aside>

      <main className="relative flex flex-col justify-center overflow-hidden px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div
          className="sunset-mesh-glow pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-45 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto mb-6 flex w-full max-w-md items-center justify-center lg:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-editorial-dark"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-editorial-dark text-white">
              <Clock className="h-5 w-5 text-amber-400" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              {siteConfig.name}
            </span>
          </Link>
        </div>

        <div className="relative mx-auto w-full max-w-md rounded-2xl border border-stone-200/90 bg-white/95 p-6 shadow-lg backdrop-blur-sm sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
