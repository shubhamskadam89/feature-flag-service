import { motion } from "motion/react";
import { BellRing, Rocket, Server, Users } from "lucide-react";
import { Section, SectionHeading, SectionLead } from "./primitives";

const PEOPLE = [
  {
    icon: Rocket,
    who: "The engineer shipping on a Friday",
    moment: "Merged at 4pm. Live for 5% of users by 4:05.",
    help: "If anything looks off, one switch turns it off. No redeploy, no revert, no weekend.",
  },
  {
    icon: Users,
    who: "The product manager asking “who sees this?”",
    moment: "Not “15%”. Android users in India on PRO: about 63,000 people.",
    help: "Agree on the audience before launch, and widen it when the numbers say yes.",
  },
  {
    icon: BellRing,
    who: "Whoever is on call at 2am",
    moment: "Checkout errors are up. The new flag went live an hour ago.",
    help: "Switch it off in a click. The audit log already says who changed what, and when.",
  },
  {
    icon: Server,
    who: "The team that runs its own stack",
    moment: "No seat pricing. No paid tier hiding the good parts.",
    help: "Open source, on your own servers. Your users' data never leaves your infrastructure.",
  },
];

export function PeopleSection() {
  return (
    <Section id="people" surface="cream">
      <div className="space-y-5">
        <SectionHeading>Made for the people who carry the release.</SectionHeading>
        <SectionLead>
          To your system, a release is a config change. To the people around it, it's a launch, a
          promise to a customer, and sometimes a pager going off. flags.dev is built for them.
        </SectionLead>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {PEOPLE.map(({ icon: Icon, who, moment, help }, i) => (
          <motion.article
            key={who}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: i * 0.08, ease: "easeOut" }}
            className="group rounded-xl border border-border bg-surface p-6 transition-colors hover:border-highlight"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-highlight transition-transform group-hover:-rotate-6">
                <Icon className="size-4" aria-hidden />
              </span>
              <h3 className="label-mono">{who}</h3>
            </div>
            <p className="mt-5 font-display text-xl leading-snug tracking-tight">{moment}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{help}</p>
          </motion.article>
        ))}
      </div>
    </Section>
  );
}
