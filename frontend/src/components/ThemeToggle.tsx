import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '../lib/utils';
import { applyTheme, getAppliedTheme, saveTheme, type Theme } from '../lib/theme';

interface ThemeToggleProps {
  className?: string;
}

// The applied theme lives on <html data-theme>, so every toggle reads it from
// the DOM. That keeps several mounted toggles (e.g. desktop and mobile navs)
// in sync without shared React state.
function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const getServerSnapshot = (): Theme => 'dark';

export function ThemeToggle({ className }: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, () => getAppliedTheme(), getServerSnapshot);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';

  const toggle = () => {
    applyTheme(next);
    saveTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      {theme === 'dark' ? <Sun aria-hidden="true" className="size-4" /> : <Moon aria-hidden="true" className="size-4" />}
    </button>
  );
}
