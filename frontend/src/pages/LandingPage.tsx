import { Navbar } from '../components/landing/Navbar';
import { HeroSection } from '../components/landing/HeroSection';
import { ProblemSection } from '../components/landing/ProblemSection';
import { WorkflowSection } from '../components/landing/WorkflowSection';
import { ReleaseSimulator } from '../components/landing/ReleaseSimulator';
import { BoundariesSection } from '../components/landing/BoundariesSection';
import { DeveloperSection } from '../components/landing/DeveloperSection';
import { PeopleSection } from '../components/landing/PeopleSection';
import { FAQSection } from '../components/landing/FAQSection';
import { FinalCta } from '../components/landing/FinalCta';
import { FooterSection } from '../components/landing/FooterSection';
import { Section } from '../components/landing/primitives';

export function LandingPage() {
  return (
    <div className="relative min-h-screen text-[var(--color-foreground)] bg-[var(--color-background)] font-sans antialiased">

      {/* Fixed Navbar */}
      <Navbar />

      {/* Hero — Impact preview above the fold */}
      <HeroSection />

      {/* People — who carries a release, and what they need */}
      <PeopleSection />

      {/* Problem — A rollout % is a control, not an answer */}
      <ProblemSection />

      {/* Workflow — 5-step release workflow */}
      <WorkflowSection />

      {/* Release Simulator — Centerpiece: WHO / HOW MUCH / WHAT IF / WHY */}
      <Section id="preview" surface="ink">
        <div className="space-y-4 mb-8">
          <p className="label-mono text-[var(--color-lime)]">Simulation</p>
          <h2 className="max-w-2xl text-3xl leading-[1.05] sm:text-4xl font-black">
            See the blast radius before you toggle.
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-[var(--color-secondary-text)]">
            Drag the rollout, change the audience, and watch who's in. Nothing here touches production.
          </p>
        </div>
        <ReleaseSimulator />
      </Section>

      {/* Boundaries — What flags.dev is and isn't */}
      <BoundariesSection />

      {/* Developer — Java SDK + HTTP API */}
      <DeveloperSection />

      {/* FAQ */}
      <FAQSection />

      {/* Final CTA */}
      <FinalCta />

      {/* Footer */}
      <FooterSection />

    </div>
  );
}

export default LandingPage;
