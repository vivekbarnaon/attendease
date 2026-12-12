import { SectionHeading } from "@/components/home/SectionHeading";

interface WorkflowStep {
  step: string;
  title: string;
  description: string;
}

const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    step: "01",
    title: "Admin Configures & Invites",
    description:
      "Admin sets up departments and creates HR or Employee accounts via secure one-time password setup links.",
  },
  {
    step: "02",
    title: "Team Checks In Daily",
    description:
      "Employees and HR log daily check-in and check-out times directly from their dedicated workspace.",
  },
  {
    step: "03",
    title: "Hours & Leaves Auto-Update",
    description:
      "The system calculates working hours, updates attendance history, and adjusts leave balances automatically.",
  },
  {
    step: "04",
    title: "HR & Admin Review Insights",
    description:
      "HR approves leave applications and exports reports while Admin oversees audit logs and organization health.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-y border-border bg-surface py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="How It Works"
          title="A clear workflow from onboarding to monthly reporting"
          description="Four structured steps keep administrators, HR teams, and employees aligned every workday."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-border bg-background p-6 transition-shadow duration-200 hover:shadow-sm"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                {item.step}
              </span>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
