import Link from "next/link";
import { Clock } from "lucide-react";
import { siteConfig } from "@/config/site";

interface FooterLink {
  label: string;
  href: string;
  isRoute?: boolean;
}

const PRODUCT_LINKS: readonly FooterLink[] = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Roles", href: "#roles" },
  { label: "Benefits", href: "#benefits" },
];

const WORKSPACE_LINKS: readonly FooterLink[] = [
  { label: "Employee & HR Login", href: "/login", isRoute: true },
  { label: "Admin Console", href: "/login", isRoute: true },
];

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-editorial-dark text-white">
                <Clock className="h-4 w-4 text-amber-400" aria-hidden="true" />
              </span>
              <span className="text-base font-bold tracking-tight text-editorial-dark">
                {siteConfig.name}
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              {siteConfig.tagline} Built for modern organizations managing daily
              attendance, working hours, and leave approvals.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 md:col-span-7 md:justify-items-end">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-editorial-dark">
                Platform
              </h3>
              <ul className="mt-4 space-y-2.5">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-sm text-muted transition-colors hover:text-accent-orange"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-editorial-dark">
                Access
              </h3>
              <ul className="mt-4 space-y-2.5">
                {WORKSPACE_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted transition-colors hover:text-accent-orange"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-stone-200 pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <p>© 2026 {siteConfig.name}. All rights reserved.</p>
          <p>Enterprise Attendance &amp; Workforce Management</p>
        </div>
      </div>
    </footer>
  );
}
