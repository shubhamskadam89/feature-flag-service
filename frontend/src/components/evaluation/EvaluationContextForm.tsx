import React, { useState } from 'react';
import { Play, Plus, Trash2, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { type Feature, type EvaluationContext } from '../../types';

interface AttributeRow {
  id: string;
  key: string;
  value: string;
}

interface EvaluationContextFormProps {
  features: Feature[];
  selectedFeatureKey: string;
  onSelectFeatureKey: (key: string) => void;
  contextKey: string;
  onChangeContextKey: (key: string) => void;
  onSubmit: (context: EvaluationContext) => void;
  isLoading: boolean;
}

export const EvaluationContextForm: React.FC<EvaluationContextFormProps> = ({
  features,
  selectedFeatureKey,
  onSelectFeatureKey,
  contextKey,
  onChangeContextKey,
  onSubmit,
  isLoading,
}) => {
  const [attributes, setAttributes] = useState<AttributeRow[]>([]);
  const [showAttributes, setShowAttributes] = useState(false);

  const handleAddAttribute = () => {
    setAttributes(prev => [...prev, { id: String(Date.now()), key: '', value: '' }]);
  };

  const handleRemoveAttribute = (id: string) => {
    setAttributes(prev => prev.filter(a => a.id !== id));
  };

  const handleUpdateAttribute = (id: string, field: 'key' | 'value', val: string) => {
    setAttributes(prev => prev.map(a => a.id === id ? { ...a, [field]: val } : a));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contextKey.trim()) return;

    const attrMap: Record<string, unknown> = {};
    attributes.forEach(a => {
      if (a.key.trim()) {
        attrMap[a.key.trim()] = a.value.trim();
      }
    });

    onSubmit({
      key: contextKey.trim(),
      attributes: Object.keys(attrMap).length > 0 ? attrMap : undefined,
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="eval-feature">Flag</Label>
        {features.length > 0 ? (
          <Select value={selectedFeatureKey} onValueChange={onSelectFeatureKey}>
            <SelectTrigger id="eval-feature" className="w-full font-mono">
              <SelectValue placeholder="Choose a flag" />
            </SelectTrigger>
            <SelectContent>
              {features.map((f) => (
                <SelectItem key={f.id} value={f.key} className="font-mono">
                  {f.key}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Input
            id="eval-feature"
            value={selectedFeatureKey}
            onChange={(e) => onSelectFeatureKey(e.target.value)}
            className="font-mono"
            placeholder="e.g. checkout-v2"
          />
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="eval-context-key">Context key</Label>
        <Input
          id="eval-context-key"
          value={contextKey}
          onChange={(e) => onChangeContextKey(e.target.value)}
          placeholder="e.g. user-123"
          className="font-mono"
          aria-describedby="eval-context-hint"
        />
        <p id="eval-context-hint" className="text-xs text-muted-foreground">
          Usually a user or account ID. The same key always lands in the same rollout bucket.
        </p>
      </div>

      <div className="grid gap-3">
        <Button
          type="button"
          variant="link"
          className="h-auto justify-start p-0 text-muted-foreground"
          aria-expanded={showAttributes}
          onClick={() => setShowAttributes(!showAttributes)}
        >
          <ChevronRight className={cn('transition-transform', showAttributes && 'rotate-90')} />
          Context attributes (optional)
        </Button>

        {showAttributes && (
          <div className="grid gap-3 rounded-md border border-border bg-muted p-4">
            <p className="text-xs text-muted-foreground">
              Sent with the request. Evaluation doesn't use attributes yet; they're reserved for targeting rules.
            </p>
            {attributes.map((attr, idx) => (
              <div key={attr.id} className="flex items-center gap-2">
                <Input
                  aria-label={`Attribute ${idx + 1} name`}
                  placeholder="country"
                  value={attr.key}
                  onChange={(e) => handleUpdateAttribute(attr.id, 'key', e.target.value)}
                  className="font-mono"
                />
                <Input
                  aria-label={`Attribute ${idx + 1} value`}
                  placeholder="IN"
                  value={attr.value}
                  onChange={(e) => handleUpdateAttribute(attr.id, 'value', e.target.value)}
                  className="font-mono"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove attribute ${idx + 1}`}
                  className="shrink-0 hover:text-destructive"
                  onClick={() => handleRemoveAttribute(attr.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={handleAddAttribute}>
              <Plus /> Add attribute
            </Button>
          </div>
        )}
      </div>

      <Button type="submit" disabled={isLoading || !contextKey.trim() || !selectedFeatureKey}>
        <Play />
        {isLoading ? 'Evaluating…' : 'Evaluate'}
      </Button>
    </form>
  );
};
