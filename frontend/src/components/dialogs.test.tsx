import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConfirmDialog, NameDialog } from './dialogs';

afterEach(cleanup);

const nameProps = {
  open: true,
  onOpenChange: () => {},
  title: 'Rename project',
  label: 'Project name',
  onValueChange: () => {},
  onSubmit: (e: React.FormEvent) => e.preventDefault(),
  submitLabel: 'Save',
  busyLabel: 'Saving…',
};

describe('NameDialog', () => {
  it('disables submit when the name is blank', () => {
    render(<NameDialog {...nameProps} value="   " />);
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('disables submit when submitDisabled is set, without the busy label', () => {
    render(<NameDialog {...nameProps} value="Checkout" submitDisabled />);
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the busy label while submitting', () => {
    render(<NameDialog {...nameProps} value="Checkout" busy />);
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeTruthy();
  });

  it('labels the input', () => {
    render(<NameDialog {...nameProps} value="Checkout" />);
    expect((screen.getByLabelText('Project name') as HTMLInputElement).value).toBe('Checkout');
  });
});

describe('ConfirmDialog', () => {
  it('calls onConfirm and shows errors', () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Archive project"
        onConfirm={onConfirm}
        confirmLabel="Archive"
        busyLabel="Archiving…"
        error="Server said no"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(screen.getByRole('alert').textContent).toContain('Server said no');
  });
});
