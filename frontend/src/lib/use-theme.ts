import { useSyncExternalStore } from 'react';
import { getAppliedTheme, type Theme } from './theme';

// The applied theme lives on <html data-theme>, so every consumer reads it from
// the DOM. That keeps several mounted readers (navbar toggles, the toaster)
// in sync without shared React state.
function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const getServerSnapshot = (): Theme => 'dark';

export function useAppliedTheme(): Theme {
  return useSyncExternalStore(subscribe, () => getAppliedTheme(), getServerSnapshot);
}
