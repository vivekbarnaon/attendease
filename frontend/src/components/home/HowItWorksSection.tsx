import { SectionHeading } from "@/components/home/SectionHeading";
import { Reveal } from "@/components/shared/Reveal";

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
      className="relative scroll-mt-16 overflow-hidden bg-editorial-dark py-16 text-white sm:py-24"
    >
      <div
        className="sunset-dark-glow pointer-events-none absolute inset-0"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="focus">
          <SectionHeading
            tone="dark"
            eyebrow="How It Works"
            title="A clear workflow from onboarding to monthly reporting"
            description="Four structured steps keep administrators, HR teams, and employees aligned every workday."
          />
        </Reveal>

        <div className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item, index) => (
            <Reveal
              key={item.step}
              delayMs={index * 110}
              variant={index % 2 === 0 ? "up" : "focus"}
            >
              <div className="group relative flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-400/40 hover:bg-white/[0.07]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 font-mono text-xs font-bold text-editorial-dark shadow-xs transition-transform duration-300 group-hover:scale-110">
                    {item.step}
                  </span>
                  <span
                    className="h-px w-12 bg-gradient-to-r from-amber-400/60 to-transparent transition-all duration-300 group-hover:w-20"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-5 text-base font-semibold tracking-tight text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-300">
                  {item.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
