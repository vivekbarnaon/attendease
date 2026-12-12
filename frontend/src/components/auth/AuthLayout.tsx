import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { siteConfig } from "@/config/site";

interface AuthLayoutProps {
  children: ReactNode;
}

interface HighlightItem {
  title: string;
  description: string;
  icon: LucideIcon;
}

const HIGHLIGHTS: readonly HighlightItem[] = [
  {
    title: "Real-Time Attendance Tracking",
    description: "Accurate daily check-ins, check-outs, and shift logs.",
    icon: Clock,
  },
  {
    title: "Simplified Leave Management",
    description: "Transparent leave balances and streamlined approvals.",
    icon: CalendarCheck,
  },
  {
    title: "Role-Based Workforce Access",
    description: "Dedicated permissions for Admin, HR, and Employee teams.",
    icon: ShieldCheck,
  },
];

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-12">
      <aside className="hidden flex-col justify-between bg-foreground px-10 py-10 text-white lg:col-span-5 lg:flex xl:px-14">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              {siteConfig.name}
            </span>
          </Link>

          <div className="mt-12">
            <h1 className="text-3xl font-bold tracking-tight text-white xl:text-4xl">
              Welcome to AttendEase
            </h1>
            <p className="mt-3 max-w-md text-base leading-7 text-slate-300">
              One secure platform for smarter workforce management.
            </p>
          </div>

          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-blue-400">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">
              Workspace Snapshot
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Active Shift
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2.5 text-left">
            <div className="rounded-lg bg-white/5 p-2.5">
              <p className="text-[11px] text-slate-400">Check-In</p>
              <p className="mt-0.5 text-sm font-semibold text-white">09:00 AM</p>
            </div>
            <div className="rounded-lg bg-white/5 p-2.5">
              <p className="text-[11px] text-slate-400">Worked</p>
              <p className="mt-0.5 text-sm font-semibold text-white">8h 15m</p>
            </div>
            <div className="rounded-lg bg-white/5 p-2.5">
              <p className="text-[11px] text-slate-400">Leaves</p>
              <p className="mt-0.5 text-sm font-semibold text-white">14 Days</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex flex-col justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="mx-auto mb-6 flex w-full max-w-md items-center justify-center lg:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-foreground"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              {siteConfig.name}
            </span>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
