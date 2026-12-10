import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Copies text and confirms with a check for two seconds. */
export const CopyButton: React.FC<{ text: string; label: string; className?: string }> = ({ text, label, className }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy to the clipboard");
    }
  };
  return (
    <Button variant="ghost" size="sm" onClick={copy} className={className} aria-label={label}>
      {copied ? <Check className="text-brand" /> : <Copy />}
      {copied ? 'Copied' : 'Copy'}
    </Button>
  );
};

/** On/off decision chip. */
export const Decision: React.FC<{ enabled: boolean; size?: 'sm' | 'lg' }> = ({ enabled, size = 'sm' }) => (
  <span
    data-state={enabled ? 'on' : 'off'}
    className={cn(
      'inline-flex items-center gap-2 rounded-md border font-mono font-semibold',
      size === 'lg' ? 'px-3 py-1.5 text-xl' : 'px-2 py-0.5 text-xs',
      enabled ? 'border-brand/40 bg-brand/10 text-brand' : 'border-border bg-muted text-muted-foreground',
    )}
  >
    <span aria-hidden="true" className={cn('size-2 rounded-full', enabled ? 'bg-brand' : 'bg-control-off')} />
    {enabled ? 'on' : 'off'}
  </span>
);
