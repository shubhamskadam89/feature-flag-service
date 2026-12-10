import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InlineError } from '@/components/ui/inline-error';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { evaluateFeature, evaluateBulkFeatures } from '../../services/evaluationService';
import { type EvaluationResult, type Feature, type EvaluationContext } from '../../types';
import { EvaluationContextForm } from './EvaluationContextForm';
import { EvaluationResultView } from './EvaluationResultView';
import { BulkEvaluationResultView } from './BulkEvaluationResultView';

interface EvaluationTesterModalProps {
  isOpen: boolean;
  onClose: () => void;
  environmentId: string;
  environmentName: string;
  features: Feature[];
  initialFeatureKey?: string;
}

export const EvaluationTesterModal: React.FC<EvaluationTesterModalProps> = ({
  isOpen,
  onClose,
  environmentId,
  environmentName,
  features,
  initialFeatureKey,
}) => {
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single');
  const [selectedFeatureKey, setSelectedFeatureKey] = useState(
    initialFeatureKey || (features.length > 0 ? features[0].key : 'checkout-v2')
  );
  const [contextKey, setContextKey] = useState('user-123');
  const [bulkKeysInput, setBulkKeysInput] = useState(
    features.map(f => f.key).join(', ')
  );

  const [isLoading, setIsLoading] = useState(false);
  const [singleResult, setSingleResult] = useState<EvaluationResult | null>(null);
  const [bulkResults, setBulkResults] = useState<EvaluationResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleEvaluateSingle = async (context: EvaluationContext) => {
    if (!environmentId || !selectedFeatureKey) return;
    setIsLoading(true);
    setError(null);
    setSingleResult(null);

    try {
      const res = await evaluateFeature(
        environmentId,
        selectedFeatureKey,
        context.key
      );
      if (res.data) {
        setSingleResult(res.data);
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Evaluation failed. Please check network connection and try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEvaluateBulk = async () => {
    if (!environmentId) return;
    const keys = bulkKeysInput
      .split(',')
      .map(k => k.trim())
      .filter(Boolean);

    if (keys.length === 0) {
      setError('Please specify at least one feature key for bulk evaluation.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setBulkResults(null);

    try {
      const res = await evaluateBulkFeatures(environmentId, {
        context: contextKey.trim() ? { key: contextKey.trim() } : null,
        keys,
      });
      if (res.data) {
        setBulkResults(res.data.results);
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Bulk evaluation failed. Please verify features and try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Test evaluation
            <Badge variant="outline" className="font-mono">{environmentName}</Badge>
          </DialogTitle>
          <DialogDescription>
            Ask the evaluation API what a given user would get, and why.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v as 'single' | 'bulk');
            setError(null);
          }}
        >
          <TabsList>
            <TabsTrigger value="single">One flag</TabsTrigger>
            <TabsTrigger value="bulk">Several flags</TabsTrigger>
          </TabsList>

          <TabsContent value="single" className="grid gap-4 pt-2">
            <EvaluationContextForm
              features={features}
              selectedFeatureKey={selectedFeatureKey}
              onSelectFeatureKey={setSelectedFeatureKey}
              contextKey={contextKey}
              onChangeContextKey={setContextKey}
              onSubmit={handleEvaluateSingle}
              isLoading={isLoading}
            />
            {singleResult && (
              <EvaluationResultView result={singleResult} contextKey={contextKey} environmentId={environmentId} />
            )}
          </TabsContent>

          <TabsContent value="bulk" className="grid gap-4 pt-2">
            <div className="grid gap-2">
              <Label htmlFor="bulk-context-key">Context key</Label>
              <Input
                id="bulk-context-key"
                value={contextKey}
                onChange={(e) => setContextKey(e.target.value)}
                placeholder="e.g. user-123"
                className="font-mono"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bulk-keys">Flag keys</Label>
              <Input
                id="bulk-keys"
                value={bulkKeysInput}
                onChange={(e) => setBulkKeysInput(e.target.value)}
                placeholder="checkout-v2, dark-mode"
                className="font-mono"
                aria-describedby="bulk-keys-hint"
              />
              <p id="bulk-keys-hint" className="text-xs text-muted-foreground">Separate keys with commas.</p>
            </div>
            <Button onClick={handleEvaluateBulk} disabled={isLoading || !bulkKeysInput.trim()}>
              <Layers />
              {isLoading ? 'Evaluating…' : 'Evaluate all'}
            </Button>
            {bulkResults && <BulkEvaluationResultView results={bulkResults} contextKey={contextKey} />}
          </TabsContent>
        </Tabs>

        {error && <InlineError message={error} onDismiss={() => setError(null)} />}
      </DialogContent>
    </Dialog>
  );
};
