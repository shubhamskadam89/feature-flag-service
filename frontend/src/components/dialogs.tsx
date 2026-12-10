import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InlineError } from '@/components/ui/inline-error';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface BaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  error?: string | null;
  onDismissError?: () => void;
  busy?: boolean;
}

interface NameDialogProps extends BaseDialogProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitLabel: string;
  busyLabel: string;
  placeholder?: string;
  /** Disables submit without showing the busy label, e.g. when nothing changed. */
  submitDisabled?: boolean;
  /** Extra fields rendered under the name input. */
  children?: React.ReactNode;
}

/** A dialog with one required name field, used for create and rename. */
export const NameDialog: React.FC<NameDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  error,
  onDismissError,
  busy,
  label,
  value,
  onValueChange,
  onSubmit,
  submitLabel,
  busyLabel,
  placeholder,
  submitDisabled,
  children,
}) => {
  const id = React.useId();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={onSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          {error ? <InlineError message={error} onDismiss={onDismissError} /> : null}
          <div className="grid gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
              id={id}
              required
              placeholder={placeholder}
              value={value}
              onChange={(e) => onValueChange(e.target.value)}
            />
          </div>
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || submitDisabled || !value.trim()}>
              {busy ? busyLabel : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

interface ConfirmDialogProps extends BaseDialogProps {
  onConfirm: () => void;
  confirmLabel: string;
  busyLabel: string;
}

/** A destructive confirmation. The description should say what is lost. */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  error,
  onDismissError,
  busy,
  onConfirm,
  confirmLabel,
  busyLabel,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description ? <DialogDescription>{description}</DialogDescription> : null}
      </DialogHeader>
      {error ? <InlineError message={error} onDismiss={onDismissError} /> : null}
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button variant="destructive" onClick={onConfirm} disabled={busy}>
          {busy ? busyLabel : confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
