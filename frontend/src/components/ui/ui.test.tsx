import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Switch } from './switch';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog';

afterEach(cleanup);

describe('Switch', () => {
  it('toggles aria-checked and uses the brand token when on', () => {
    render(<Switch aria-label="Enable flag" />);
    const sw = screen.getByRole('switch', { name: 'Enable flag' });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(sw.className).toContain('data-[state=unchecked]:bg-control-off');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(sw.className).toContain('data-[state=checked]:bg-brand');
  });
});

describe('Dialog', () => {
  it('opens and renders its title on the popover surface', () => {
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Delete flag</DialogTitle>
          <DialogDescription>This cannot be undone.</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    fireEvent.click(screen.getByText('Open'));
    const dialog = screen.getByRole('dialog');
    expect(screen.getByText('Delete flag')).toBeTruthy();
    expect(dialog.className).toContain('bg-popover');
    expect(dialog.className).toContain('zoom-in-98');
  });
});
