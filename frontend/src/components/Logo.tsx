import { cn } from '../lib/utils';

type LogoProps = {
  variant?: 'full' | 'mark';
  className?: string;
};

/** The flags.dev logo, recoloured per theme (see scripts/recolor-logo.mjs). */
export function Logo({ variant = 'full', className }: LogoProps) {
  const name = variant === 'mark' ? 'mark' : 'logo';
  return (
    <>
      <img src={`/${name}-on-dark.png`} alt="flags.dev" className={cn('block light:hidden', className)} />
      <img src={`/${name}-on-light.png`} alt="flags.dev" className={cn('hidden light:block', className)} />
    </>
  );
}
