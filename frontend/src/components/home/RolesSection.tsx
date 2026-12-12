import type { LucideIcon } from "lucide-react";
import { Check, Shield, UserCheck, Users } from "lucide-react";
import { SectionHeading } from "@/components/home/SectionHeading";

interface RoleCard {
  name: string;
  subtitle: string;
  icon: LucideIcon;
  capabilities: readonly string[];
}

const ROLES: readonly RoleCard[] = [
  {
    name: "Admin",
    subtitle: "System governance & access control",
    icon: Shield,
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
      className="scroll-mt-20 bg-background py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Role-Based Access"
          title="Tailored workspaces for every team level"
          description="Strict server-verified permissions ensure each user sees the exact tools and records relevant to their role."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {ROLES.map((role) => {
            const Icon = role.icon;
            return (
              <article
                key={role.name}
                className="flex flex-col rounded-xl border border-border bg-surface p-6 shadow-xs transition-shadow duration-200 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      {role.name}
                    </h3>
                    <p className="text-xs text-muted">{role.subtitle}</p>
                  </div>
                </div>

                <ul className="mt-6 space-y-3 border-t border-border pt-5">
                  {role.capabilities.map((capability) => (
                    <li
                      key={capability}
                      className="flex items-start gap-2.5 text-sm leading-6 text-muted"
                    >
                      <Check
                        className="mt-1 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{capability}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
