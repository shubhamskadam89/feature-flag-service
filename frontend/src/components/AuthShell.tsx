import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AuthGraphic } from './AuthGraphic';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

interface AuthShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

/** Two-column frame shared by the login and register pages. */
export const AuthShell: React.FC<AuthShellProps> = ({ title, description, children, footer }) => (
  <div className="flex min-h-screen w-full bg-background text-foreground">
    <div className="relative flex w-full flex-col px-6 py-6 md:w-1/2 md:px-16">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Home
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto flex w-full max-w-sm grow flex-col justify-center gap-8 py-12">
        <div className="space-y-3">
          <Logo className="h-7" />
          <h1 className="text-4xl text-foreground">{title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        </div>
        {children}
        <div className="border-t border-border pt-4 text-sm text-muted-foreground">{footer}</div>
      </div>
    </div>

    <div className="hidden min-h-screen w-1/2 border-l border-border md:block">
      <AuthGraphic />
    </div>
  </div>
);

export default AuthShell;
