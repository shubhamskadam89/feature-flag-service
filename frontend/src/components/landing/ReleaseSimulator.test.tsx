import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { ReleaseSimulator } from './ReleaseSimulator';

const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\(/;

describe('ReleaseSimulator', () => {
  afterEach(cleanup);

  it('uses theme tokens, not raw colours (trace collapsed and expanded)', () => {
    const { container } = render(<ReleaseSimulator />);
    expect(container.innerHTML).not.toMatch(RAW_COLOR);

    fireEvent.click(screen.getByRole('button', { name: /evaluation trace/i }));
    expect(screen.getByText(/system evaluation trace/i)).toBeTruthy();
    expect(container.innerHTML).not.toMatch(RAW_COLOR);
  });

  it('is an inverse surface panel', () => {
    const { container } = render(<ReleaseSimulator />);
    expect((container.firstElementChild as HTMLElement).className.split(/\s+/)).toContain('surface-ink');
  });
});
