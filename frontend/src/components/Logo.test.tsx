import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Logo } from './Logo';

describe('Logo', () => {
  afterEach(cleanup);

  it('renders both theme images', () => {
    render(<Logo />);
    const imgs = screen.getAllByRole('img', { hidden: true });
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual(['/logo-on-dark.png', '/logo-on-light.png']);
    expect(imgs[0].className).toContain('light:hidden');
    expect(imgs[1].className).toMatch(/\bhidden\b.*light:block/);
    expect(imgs.every((i) => i.getAttribute('alt') === 'flags.dev')).toBe(true);
  });

  it('renders both images as block so the caption does not shift between themes', () => {
    render(<Logo />);
    const [dark, light] = screen.getAllByRole('img', { hidden: true });
    expect(dark.className.split(' ')).toContain('block');
    expect(dark.className.split(' ')).toContain('light:hidden');
    expect(light.className.split(' ')).toContain('light:block');
  });

  it('mark variant uses the mark files', () => {
    render(<Logo variant="mark" />);
    const imgs = screen.getAllByRole('img', { hidden: true });
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual(['/mark-on-dark.png', '/mark-on-light.png']);
  });

  it('applies className to both images', () => {
    render(<Logo className="h-6" />);
    const imgs = screen.getAllByRole('img', { hidden: true });
    expect(imgs.every((i) => i.className.split(' ').includes('h-6'))).toBe(true);
  });
});
