import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";
import { Section, SectionHeading } from "./primitives";

const FAQ = [
  {
    q: "What is flags.dev?",
    a: "An open-source feature-flag service. You turn features on for chosen people first, see exactly who they are, widen the rollout when you are sure, and switch it off instantly if you are not. You run it on your own servers.",
  },
  {
    q: "Is flags.dev a replacement for our analytics platform?",
    a: "No. flags.dev focuses on release-specific exposure and evaluation. Your existing analytics, warehouse, and customer-data systems remain the source of broader product and business analysis.",
  },
  {
    q: "Does flags.dev need access to our database?",
    a: "No. flags.dev is designed around an explicit evaluation-context contract rather than requiring direct access to your application database.",
  },
  {
    q: "Are exposure numbers exact?",
    a: "Evaluation decisions are deterministic. Population and exposure figures may be estimates when calculated from an incomplete or sampled context population — flags.dev makes that distinction explicit.",
  },
  {
    q: "How does percentage rollout work?",
    a: "Percentage rollout uses deterministic bucket hashing, so the same context receives the same variation for a given configuration.",
  },
  {
    q: "Is evaluation fast enough for the request path?",
    a: "It is built for it. Rules are cached in Redis and invalidated after every change is committed, and if Redis is unavailable evaluation falls back to PostgreSQL instead of failing. Latency figures are published only once the benchmarks are reproducible.",
  },
  {
    q: "How are teams and environments kept apart?",
    a: "Every organization, project and environment is scoped separately. Applications authenticate with an API key per environment, so a staging key can never read production flags.",
  },
  {
    q: "What does it run on, and how is it tested?",
    a: "A Spring Boot service with PostgreSQL and Redis, plus a React dashboard. Evaluation behaviour, including percentage bucketing, is covered by the test suite in the repository.",
  },
  {
    q: "Does flags.dev support SDKs?",
    a: "Developer SDK support begins with Java, alongside an API-key authenticated HTTP evaluation API. Only implemented and documented SDKs are presented as available.",
  },
];

export function FAQSection() {
  const [open, setOpen] = useState<string | null>(FAQ[0]?.q ?? null);

  return (
    <Section id="faq" surface="cream">
      <SectionHeading>The technical questions.</SectionHeading>

      <dl className="mt-10 border-t border-border">
        {FAQ.map((item) => {
          const isOpen = open === item.q;
          return (
            <div key={item.q} className="border-b border-border">
              <dt>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : item.q)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="font-display text-xl tracking-tight">{item.q}</span>
                  <ChevronRight
                    className={cn(
                      "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                      isOpen && "rotate-90",
                    )}
                    aria-hidden
                  />
                </button>
              </dt>
              {isOpen && (
                <dd className="max-w-3xl pb-5 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </dd>
              )}
            </div>
          );
        })}
      </dl>
    </Section>
  );
}
