import { BASELINE_ROLLOUT, FLAG_KEY } from "../../lib/release-demo";
import { Section, SectionHeading, SectionLead } from "./primitives";

const QUESTIONS = [
  { q: "Who gets it?", a: "The actual people your rules pick: Android users in India on the PRO plan, not just “15%”." },
  { q: "How many?", a: "A real number of people, before you flip anything." },
  {
    q: "What if?",
    a: "Slide it to 25% and see who joins before you commit to it.",
  },
  { q: "Why me?", a: "When a customer asks why they see the new checkout, you can show them the exact rule." },
];

export function ProblemSection() {
  return (
    <Section id="problem" surface="sand">
      <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <div className="space-y-5">
          <SectionHeading>A rollout percentage is a control. It is not an answer.</SectionHeading>
          <SectionLead>
            “{BASELINE_ROLLOUT}%” tells your system what to do. It doesn't tell you, your product
            manager or your support team who is about to see the change.
          </SectionLead>

          <div className="mt-8 max-w-sm rounded-xl border border-border bg-surface p-5 font-mono text-sm">
            <p>{FLAG_KEY}</p>
            <p className="mt-3 text-muted-foreground">India · PRO · Android</p>
            <p className="text-muted-foreground">{BASELINE_ROLLOUT}% rollout</p>
            <p className="mt-4 text-muted-foreground">↓</p>
            <p className="mt-4">What does this actually affect?</p>
          </div>
        </div>

        <dl className="divide-y divide-border border-y border-border">
          {QUESTIONS.map((item) => (
            <div key={item.q} className="grid gap-1 py-5 sm:grid-cols-[9rem_1fr] sm:gap-6">
              <dt className="font-display text-xl tracking-tight">{item.q}</dt>
              <dd className="text-sm leading-relaxed text-muted-foreground">{item.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
