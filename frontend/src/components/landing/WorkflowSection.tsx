import { useEffect, useRef, useState } from "react";

const STEPS = [
  {
    n: "01",
    label: "Define",
    body: "Pick who should see it first: a country, a plan, a platform, or just your own team.",
    capability: "Evaluation Context",
  },
  {
    n: "02",
    label: "Understand",
    body: "See how many real people that is, and who they are, before anything changes.",
    capability: "Exposure analysis",
  },
  {
    n: "03",
    label: "Simulate",
    body: "Try 25%, or a different audience, and compare the two. Production stays untouched.",
    capability: "Impact simulation",
  },
  {
    n: "04",
    label: "Release",
    body: "Turn it on. The same person always gets the same answer, so nobody flickers between old and new.",
    capability: "Deterministic evaluation",
  },
  {
    n: "05",
    label: "Explain",
    body: "When someone asks “why do I see this?”, look up the exact rule that decided it.",
    capability: "Evaluation explanation",
  },
];

export function WorkflowSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [translateX, setTranslateX] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    window.addEventListener("resize", checkMobile);
    checkMobile();
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (isMobile) return;

    const handleScroll = () => {
      if (!containerRef.current || !trackRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const scrollHeight = containerRef.current.offsetHeight;
      const viewportHeight = window.innerHeight;

      // Calculate vertical scroll progress relative to the container height
      const end = scrollHeight - viewportHeight;
      const current = -rect.top;

      let progress: number;
      if (current < 0) {
        progress = 0;
      } else if (current > end) {
        progress = 1;
      } else {
        progress = current / end;
      }

      setScrollProgress(progress);

      const trackWidth = trackRef.current.scrollWidth;
      const viewportWidth = trackRef.current.parentElement?.offsetWidth || 0;
      const maxTranslate = Math.max(0, trackWidth - viewportWidth);
      setTranslateX(progress * maxTranslate);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [isMobile]);

  if (isMobile) {
    // Clean mobile vertical timeline fallback that prevents height/overflow cutoff
    return (
      <section id="workflow" className="border-t border-border surface-cream px-5 py-20 sm:px-8">
        <div className="mx-auto w-full max-w-3xl space-y-12">
          
          <div className="space-y-5">
            <p className="label-mono">Release Lifecycle</p>
            <h2 className="font-display text-2xl leading-[1.05] sm:text-4xl font-black tracking-tight text-foreground">
              From configuration to release decision.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
              flags.dev connects targeting, exposure, deterministic evaluation, and evaluation reasoning into one unified release workflow.
            </p>
          </div>

          <div className="relative space-y-8 pl-6 border-l border-border ml-3">
            {STEPS.map((step) => (
              <div key={step.n} className="relative space-y-3">
                {/* Number bullet positioned absolutely on the border-l line */}
                <span className="absolute -left-[35px] top-1 flex h-6 w-6 items-center justify-center rounded-full bg-highlight font-mono text-xs font-bold text-on-highlight border border-control-off">
                  {step.n}
                </span>
                
                <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
                  <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
                    <h3 className="font-display text-base font-bold tracking-tight text-foreground uppercase">
                      {step.label}
                    </h3>
                    <span className="rounded-full bg-highlight px-2.5 py-0.5 font-mono text-xs font-bold text-on-highlight uppercase tracking-wider">
                      {step.capability}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>
    );
  }

  // Desktop horizontal sticky scrolling timeline
  return (
    <section 
      ref={containerRef} 
      id="workflow" 
      className="relative h-[350vh] border-t border-border surface-cream"
    >
      <div className="sticky top-0 h-screen overflow-hidden flex items-center">
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 flex flex-col lg:flex-row gap-12 lg:gap-16 justify-between items-center">
          
          {/* Left Column: Fixed Content */}
          <div className="w-full lg:w-[32%] space-y-6">
            <p className="label-mono">Release Lifecycle</p>
            <h2 className="font-display text-2xl leading-[1.05] sm:text-4xl font-black tracking-tight text-foreground">
              From configuration to release decision.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
              flags.dev connects targeting, exposure, deterministic evaluation, and evaluation reasoning into one unified release workflow.
            </p>

            <div className="pt-6 space-y-2">
              <div className="flex justify-between items-center text-xs font-mono text-muted-foreground">
                <span>TIMELINE PROGRESS</span>
                <span>{(scrollProgress * 100).toFixed(0)}%</span>
              </div>
              <div className="h-1.5 w-full bg-border/50 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-highlight transition-all duration-100 ease-out" 
                  style={{ width: `${scrollProgress * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Horizontal Timeline Track */}
          <div className="w-full lg:w-[65%] overflow-hidden relative">
            {/* Progress Arrow Path Overlay in Background */}
            <div className="absolute left-6 right-6 top-[39px] h-0.5 bg-border/40 -z-10">
              <div 
                className="h-full bg-highlight transition-all duration-75"
                style={{ width: `${scrollProgress * 100}%` }}
              />
            </div>

            <div 
              ref={trackRef} 
              className="flex gap-8 py-8 transition-transform duration-75 ease-out relative"
              style={{ transform: `translate3d(-${translateX}px, 0, 0)` }}
            >
              {STEPS.map((step) => (
                <div 
                  key={step.n} 
                  className="w-[320px] lg:w-[360px] shrink-0 rounded-xl border border-border bg-surface p-6 transition-all duration-300 hover:border-control-off hover:shadow-xl hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-sunken font-mono text-xs font-bold text-muted-foreground border border-border">
                        {step.n}
                      </span>
                    </div>
                    <span className="rounded-full bg-highlight px-2.5 py-0.5 font-mono text-xs font-bold text-on-highlight uppercase tracking-wider">
                      {step.capability}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-foreground mb-2 uppercase">
                    {step.label}
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
