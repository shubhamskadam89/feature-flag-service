import { Logo } from '../Logo';

const REPO_URL = "https://github.com/shubhamskadam89/feature-flag-service";

const GROUPS = [
  {
    title: "Product",
    links: [
      { label: "Release preview", href: "#preview" },
      { label: "Workflow", href: "#workflow" },
      { label: "Who it's for", href: "#people" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Integration", href: "#developers" },
      { label: "GitHub", href: REPO_URL },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/register" },
    ],
  },
];

export function FooterSection() {
  return (
    <footer className="surface-cream border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
           <Logo className="h-6" />
          </div>
          <p className="max-w-xs font-mono text-xs text-muted-foreground">
            Feature flags for informed releases
          </p>
        </div>

        {GROUPS.map((group) => (
          <div key={group.title} className="space-y-3">
            <p className="label-mono">{group.title}</p>
            <ul className="space-y-2">
              {group.links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto w-full max-w-6xl border-t border-border px-5 py-6 sm:px-8">
        <p className="font-mono text-xs text-muted-foreground">
          © {new Date().getFullYear()} flags.dev · Exposure figures shown on this page are
          deterministic demo projections.
        </p>
      </div>
    </footer>
  );
}
