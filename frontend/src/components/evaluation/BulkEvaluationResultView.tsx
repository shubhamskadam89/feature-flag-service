import React from 'react';
import { type EvaluationResult } from '../../types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Decision } from './parts';
import { describeReason } from './reason';

interface BulkEvaluationResultViewProps {
  results: EvaluationResult[];
  contextKey: string;
}

export const BulkEvaluationResultView: React.FC<BulkEvaluationResultViewProps> = ({ results, contextKey }) => {
  const onCount = results.filter((r) => r.enabled).length;
  return (
    <section aria-live="polite" className="grid gap-2">
      <p className="text-sm text-muted-foreground">
        <code className="font-mono text-foreground">{contextKey || 'anonymous'}</code> gets {onCount} of{' '}
        {results.length} flags.
      </p>
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Flag</TableHead>
              <TableHead>Result</TableHead>
              <TableHead>Why</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((res) => (
              <TableRow key={res.key}>
                <TableCell className="font-mono text-xs text-foreground">{res.key}</TableCell>
                <TableCell>
                  <Decision enabled={res.enabled} />
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {describeReason(res.reason)}
                  {res.reason?.type === 'PERCENTAGE_ROLLOUT' && res.reason.bucket !== undefined && (
                    <span className="block font-mono text-xs tabular-nums">
                      bucket {res.reason.bucket.toLocaleString()} {res.enabled ? '<' : '≥'}{' '}
                      {res.reason.threshold?.toLocaleString()}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
};
