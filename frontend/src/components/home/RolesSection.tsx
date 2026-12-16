import type { LucideIcon } from "lucide-react";
import { Check, Shield, UserCheck, Users } from "lucide-react";
import { SectionHeading } from "@/components/home/SectionHeading";
import { Reveal, type RevealVariant } from "@/components/shared/Reveal";
import { cn } from "@/lib/cn";

interface RoleCard {
  name: string;
  subtitle: string;
  icon: LucideIcon;
  featured?: boolean;
  revealVariant: RevealVariant;
  capabilities: readonly string[];
}

const ROLES: readonly RoleCard[] = [
  {
    name: "Admin",
    subtitle: "System governance & access control",
    icon: Shield,
    revealVariant: "slide-left",
    capabilities: [
      "Create and manage HR and Employee accounts",
      "Send secure email setup links (no plain-text passwords)",
      "Manage company departments and designations",
      "Monitor system-wide metrics and audit logs",
    ],
  },
  {
    name: "HR",
    subtitle: "Workforce operations & personal self-service",
    icon: Users,
    featured: true,
    revealVariant: "scale",
    capabilities: [
      "Manage employee records and attendance logs",
      "Approve or reject leave applications with balance checks",
      "Generate workforce attendance reports and analytics",
      "Mark personal attendance and apply for personal leave",
    ],
  },
  {
    name: "Employee",
    subtitle: "Daily attendance & leave tracking",
    icon: UserCheck,
    revealVariant: "slide-right",
    capabilities: [
      "Mark daily check-in and check-out with one click",
      "Track real-time working hours and shift totals",
      "View personal attendance history and status records",
      "Apply for leave and monitor remaining leave balance",
    ],
  },
];

export function RolesSection() {
  return (
    <section
      id="roles"
      className="scroll-mt-16 overflow-x-clip border-b border-stone-200/80 bg-editorial-warm py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="focus">
          <SectionHeading
            eyebrow="Role-Based Access"
            title="Tailored workspaces for every team level"
            description="Strict server-verified permissions ensure each user sees the exact tools and records relevant to their role."
          />
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:mt-14 lg:grid-cols-3">
          {ROLES.map((role, index) => {
            const Icon = role.icon;
            const isFeatured = Boolean(role.featured);

            return (
              <Reveal
                key={role.name}
                delayMs={index * 100}
                variant={role.revealVariant}
              >
                <article
                  className={cn(
                    "relative flex h-full flex-col overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1.5 sm:p-7",
                    isFeatured
                      ? "border-editorial-dark bg-editorial-dark text-white shadow-xl"
                      : "border-stone-200 bg-white text-editorial-dark shadow-xs hover:border-orange-300 hover:shadow-md"
                  )}
                >
                  {isFeatured && (
                    <div
                      className="sunset-dark-glow pointer-events-none absolute inset-0 opacity-80"
                      aria-hidden="true"
                    />
                  )}

                  <div className="relative flex items-center gap-3.5">
                    <div
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                        isFeatured
                          ? "bg-gradient-to-br from-amber-400 to-orange-600 text-editorial-dark"
                          : "bg-orange-50 text-accent-orange ring-1 ring-orange-200/80"
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3
                        className={cn(
                          "text-lg font-bold tracking-tight",
                          isFeatured ? "text-white" : "text-editorial-dark"
                        )}
                      >
                        {role.name}
                      </h3>
                      <p
                        className={cn(
                          "text-xs",
                          isFeatured ? "text-slate-300" : "text-muted"
                        )}
                      >
                        {role.subtitle}
                      </p>
                    </div>
                  </div>

                  <ul
                    className={cn(
                      "relative mt-6 space-y-3 border-t pt-5",
                      isFeatured ? "border-white/10" : "border-stone-200"
                    )}
                  >
                    {role.capabilities.map((capability) => (
                      <li
                        key={capability}
                        className={cn(
                          "flex items-start gap-2.5 text-sm leading-6",
                          isFeatured ? "text-slate-200" : "text-muted"
                        )}
                      >
                        <Check
                          className={cn(
                            "mt-1 h-4 w-4 shrink-0",
                            isFeatured ? "text-amber-400" : "text-accent-orange"
                          )}
                          aria-hidden="true"
                        />
                        <span>{capability}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
