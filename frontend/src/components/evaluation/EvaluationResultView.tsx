import React from 'react';
import { type EvaluationResult } from '../../types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CopyButton, Decision } from './parts';
import { describeReason } from './reason';

interface EvaluationResultViewProps {
  result: EvaluationResult;
  contextKey: string;
  environmentId: string;
}

const BUCKETS = 1_000_000;
const toPct = (n: number, max = 100) => Math.min(max, Math.max(0, (n / BUCKETS) * 100));

export const EvaluationResultView: React.FC<EvaluationResultViewProps> = ({ result, contextKey, environmentId }) => {
  const curlSnippet = `curl -X GET "http://localhost:8080/api/v1/evaluate/environments/${environmentId}/features/${result.key}?contextKey=${encodeURIComponent(contextKey)}" \\\n  -H "Accept: application/json"`;
  const json = JSON.stringify(result, null, 2);
  const bucket = result.reason?.bucket;
  const threshold = result.reason?.threshold;
  const isRollout = result.reason?.type === 'PERCENTAGE_ROLLOUT';

  return (
    <section aria-live="polite" className="grid gap-4 rounded-lg border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1">
          <p className="text-sm text-muted-foreground">
            <code className="font-mono text-foreground">{result.key}</code> for{' '}
            <code className="font-mono text-foreground">{contextKey}</code>
          </p>
          <p className="text-sm text-muted-foreground">{describeReason(result.reason)}</p>
        </div>
        <Decision enabled={result.enabled} size="lg" />
      </div>

      {isRollout && bucket !== undefined && threshold !== undefined && (
        <div className="grid gap-2 border-t border-border pt-4">
          <div
            className="relative h-3 w-full overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={`Bucket ${bucket.toLocaleString()} of ${BUCKETS.toLocaleString()}; users below ${threshold.toLocaleString()} get the flag`}
          >
            <div className="absolute inset-y-0 left-0 bg-brand/30" style={{ width: `${toPct(threshold)}%` }} />
            <div className="absolute inset-y-0 w-1 bg-highlight" style={{ left: `${toPct(bucket, 99)}%` }} />
          </div>
          <div className="flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
            <span>0</span>
            <span>
              bucket {bucket.toLocaleString()} {result.enabled ? '<' : '≥'} threshold {threshold.toLocaleString()}
            </span>
            <span>{BUCKETS.toLocaleString()}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {result.enabled
              ? 'This context lands inside the rollout, so it gets the flag.'
              : 'This context lands outside the rollout, so it does not get the flag yet.'}
          </p>
        </div>
      )}

      <Tabs defaultValue="json" className="border-t border-border pt-4">
        <TabsList>
          <TabsTrigger value="json">Response</TabsTrigger>
          <TabsTrigger value="curl">cURL</TabsTrigger>
        </TabsList>
        <TabsContent value="json">
          <CodeBlock code={json} copyLabel="Copy response JSON" />
        </TabsContent>
        <TabsContent value="curl">
          <CodeBlock code={curlSnippet} copyLabel="Copy cURL command" />
        </TabsContent>
      </Tabs>
    </section>
  );
};

const CodeBlock: React.FC<{ code: string; copyLabel: string }> = ({ code, copyLabel }) => (
  <div className="relative rounded-md border border-border bg-muted">
    <CopyButton text={code} label={copyLabel} className="absolute top-1.5 right-1.5" />
    <pre className="max-h-64 overflow-auto p-3 pr-24 font-mono text-xs text-foreground">{code}</pre>
  </div>
);
