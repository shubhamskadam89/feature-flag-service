import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Flag, Plus, Search, Edit3, Trash2, AlertTriangle, FlaskConical, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { 
  getFeatures, 
  createFeature, 
  updateFeature, 
  deleteFeature, 
  getFeatureStates, 
  toggleFeatureState 
} from '../../services/featureService';
import { getProjectByIdWithinOrganization } from '../../services/projectService';
import { getOrganizations } from '../../services/organizationService';
import { type Project, type Feature } from '../../types';
import { EvaluationTesterModal } from '../../components/EvaluationTesterModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/ui/page-header';
import { StatusDot } from '@/components/ui/status-dot';
import { EmptyState } from '@/components/ui/empty-state';
import { InlineError } from '@/components/ui/inline-error';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDialog } from '../../components/dialogs';

export const FeatureFlagListPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  const [project, setProject] = useState<Project | null>(null);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [featureStatesMap, setFeatureStatesMap] = useState<Record<string, boolean>>({});
  const [isPendingMap, setIsPendingMap] = useState<Record<string, boolean>>({});
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');

  // Environment and user context
  const [activeEnvId, setActiveEnvId] = useState<string | null>(null);
  const [activeEnvName, setActiveEnvName] = useState<string | null>(null);
  const [currentOrgRole, setCurrentOrgRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');

  // Modals Visibility
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isTesterOpen, setIsTesterOpen] = useState(false);
  const [testerInitialKey, setTesterInitialKey] = useState<string | undefined>(undefined);

  // Form Fields
  const [selectedFeature, setSelectedFeature] = useState<Feature | null>(null);
  const [flagKey, setFlagKey] = useState('');
  const [flagName, setFlagName] = useState('');
  const [flagDescription, setFlagDescription] = useState('');
  
  // Local Validation Error
  const [validationError, setValidationError] = useState<string | null>(null);

  const fetchEnvContext = () => {
    const envId = localStorage.getItem('activeEnvironmentId');
    const envName = localStorage.getItem('activeEnvironmentName');
    setActiveEnvId(envId);
    setActiveEnvName(envName);
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchEnvContext();
    window.addEventListener('envChanged', fetchEnvContext);
    return () => window.removeEventListener('envChanged', fetchEnvContext);
  }, []);

  const loadData = async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);
    try {
      // 1. Fetch organization role context
      const activeOrgId = localStorage.getItem('activeOrgId');
      if (activeOrgId) {
        const orgsResponse = await getOrganizations();
        const currentOrg = orgsResponse.data.find(org => org.id === activeOrgId);
        if (currentOrg) {
          setCurrentOrgRole(currentOrg.role);
        }
      }

      // 2. Fetch project context details
      const projectResponse = await getProjectByIdWithinOrganization(projectId);
      if (projectResponse.data) {
        setProject(projectResponse.data);
      }

      // 3. Fetch project features
      const featuresResponse = await getFeatures(projectId);
      const fetchedFeatures = featuresResponse.data || [];
      setFeatures(fetchedFeatures);

      // 4. Fetch environment feature states if environment is active
      const envId = localStorage.getItem('activeEnvironmentId');
      if (envId) {
        const statesResponse = await getFeatureStates(envId);
        const fetchedStates = statesResponse.data || [];
        const stateMap: Record<string, boolean> = {};
        fetchedFeatures.forEach(f => {
          const match = fetchedStates.find(s => s.featureId === f.id);
          stateMap[f.id] = match ? match.enabled : false;
        });
        setFeatureStatesMap(stateMap);
      } else {
        setFeatureStatesMap({});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load feature flag list.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
    loadData();
  }, [projectId, activeEnvId]);

  const handleToggle = async (feature: Feature) => {
    if (!activeEnvId || currentOrgRole !== 'ADMIN') return;
    const featureId = feature.id;
    const currentVal = !!featureStatesMap[featureId];
    const newVal = !currentVal;

    // Optimistic: flip now, roll back if the server refuses.
    setFeatureStatesMap(prev => ({ ...prev, [featureId]: newVal }));
    setIsPendingMap(prev => ({ ...prev, [featureId]: true }));
    setError(null);

    try {
      await toggleFeatureState(activeEnvId, feature.key, newVal);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Permission denied or network error.';
      setFeatureStatesMap(prev => ({ ...prev, [featureId]: currentVal }));
      toast.error(`Couldn't turn ${feature.key} ${newVal ? 'on' : 'off'}`, { description: errorMsg });
    } finally {
      setIsPendingMap(prev => ({ ...prev, [featureId]: false }));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (!projectId || currentOrgRole !== 'ADMIN') return;

    // Key Validation Regex
    const keyRegex = /^[a-z0-9_.-]+$/;
    if (!keyRegex.test(flagKey)) {
      setValidationError('Key must contain only lowercase letters, numbers, underscores, dots, or hyphens.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await createFeature(projectId, flagKey, flagName, flagDescription);
      setIsCreateOpen(false);
      setFlagKey('');
      setFlagName('');
      setFlagDescription('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create feature.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !selectedFeature || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      await updateFeature(projectId, selectedFeature.id, flagName, flagDescription);
      setIsEditOpen(false);
      setFlagName('');
      setFlagDescription('');
      setSelectedFeature(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update feature metadata.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!projectId || !selectedFeature || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      await deleteFeature(projectId, selectedFeature.id);
      setIsDeleteOpen(false);
      setSelectedFeature(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete feature.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredFeatures = features.filter(f => 
    f.key.toLowerCase().includes(searchText.toLowerCase()) ||
    f.name.toLowerCase().includes(searchText.toLowerCase()) ||
    (f.description && f.description.toLowerCase().includes(searchText.toLowerCase()))
  );

  const isAdmin = currentOrgRole === 'ADMIN';
  const openCreate = () => {
    setFlagKey('');
    setFlagName('');
    setFlagDescription('');
    setValidationError(null);
    setError(null);
    setIsCreateOpen(true);
  };
  const openTester = (key?: string) => {
    setTesterInitialKey(key);
    setIsTesterOpen(true);
  };
  const dialogOpen = isCreateOpen || isEditOpen || isDeleteOpen;
  const editUnchanged =
    flagName === selectedFeature?.name && flagDescription === (selectedFeature?.description || '');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Feature flags"
        description={
          activeEnvName
            ? `Flags belong to ${project?.name ?? 'this project'}. On/off state shown for ${activeEnvName}.`
            : `Flags belong to ${project?.name ?? 'this project'}. Pick an environment to see and change their state.`
        }
        actions={
          <>
            <Button variant="outline" onClick={() => openTester()} disabled={!activeEnvId}>
              <FlaskConical /> Test evaluation
            </Button>
            {isAdmin && (
              <Button onClick={openCreate}>
                <Plus /> New flag
              </Button>
            )}
          </>
        }
      />

      {error && !dialogOpen && features.length > 0 && (
        <InlineError message={error} onDismiss={() => setError(null)} />
      )}

      {!activeEnvId && features.length > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Layers className="size-4 shrink-0" aria-hidden="true" />
          Choose an environment in the top bar to turn flags on or off.
        </div>
      )}

      {features.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search flags"
            placeholder="Search by name, key or description…"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9"
          />
        </div>
      )}

      {isLoading && features.length === 0 ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : error && features.length === 0 && !dialogOpen ? (
        <EmptyState
          tone="error"
          icon={AlertTriangle}
          title="Couldn't load flags"
          description={error}
          action={<Button variant="outline" onClick={loadData}>Try again</Button>}
        />
      ) : features.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No flags yet"
          description="Create a flag once for the project, then turn it on or off separately in each environment."
          action={isAdmin ? <Button variant="outline" onClick={openCreate}><Plus /> New flag</Button> : undefined}
        />
      ) : filteredFeatures.length === 0 ? (
        <EmptyState icon={Search} title={`No flags match "${searchText}"`} />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <h2 className="text-sm font-semibold text-foreground">
              {activeEnvName ? `${activeEnvName}` : 'All flags'}
            </h2>
            <span className="text-sm text-muted-foreground tabular-nums">
              {filteredFeatures.filter((f) => featureStatesMap[f.id]).length} of {filteredFeatures.length} on
            </span>
          </div>
          <ul>
            <AnimatePresence initial={false}>
              {filteredFeatures.map((flag) => {
                const isEnabled = !!featureStatesMap[flag.id];
                const isPending = !!isPendingMap[flag.id];
                const canToggle = isAdmin && !!activeEnvId && !isPending;
                return (
                  <motion.li
                    key={flag.id}
                    layout="position"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="flex flex-col gap-4 border-b border-border px-5 py-4 transition-colors last:border-b-0 hover:bg-muted sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{flag.name}</span>
                        <Badge variant="outline" className="font-mono text-xs lowercase">{flag.type}</Badge>
                      </div>
                      <p className="font-mono text-xs text-muted-foreground select-all">{flag.key}</p>
                      {flag.description && (
                        <p className="max-w-xl text-sm text-muted-foreground">{flag.description}</p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                      {activeEnvId && (
                        <div className="flex items-center gap-3">
                          <StatusDot
                            status={isEnabled ? 'on' : 'off'}
                            label={isEnabled ? 'On' : 'Off'}
                            className="w-10 text-muted-foreground"
                          />
                          <Switch
                            checked={isEnabled}
                            disabled={!canToggle}
                            onCheckedChange={() => handleToggle(flag)}
                            aria-label={`${flag.name} in ${activeEnvName ?? 'this environment'}`}
                            title={isAdmin ? undefined : 'Only organization admins can change flags'}
                          />
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!activeEnvId}
                          onClick={() => openTester(flag.key)}
                        >
                          <FlaskConical /> Test
                        </Button>
                        {isAdmin && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${flag.name}`}
                              onClick={() => {
                                setSelectedFeature(flag);
                                setFlagName(flag.name);
                                setFlagDescription(flag.description || '');
                                setError(null);
                                setIsEditOpen(true);
                              }}
                            >
                              <Edit3 />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Archive ${flag.name}`}
                              className="hover:text-destructive"
                              onClick={() => {
                                setSelectedFeature(flag);
                                setError(null);
                                setIsDeleteOpen(true);
                              }}
                            >
                              <Trash2 />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate} className="grid gap-4" noValidate>
            <DialogHeader>
              <DialogTitle>New flag</DialogTitle>
              <DialogDescription>It starts off in every environment.</DialogDescription>
            </DialogHeader>
            {(validationError || error) && (
              <InlineError
                message={(validationError || error) as string}
                onDismiss={() => {
                  setValidationError(null);
                  setError(null);
                }}
              />
            )}
            <div className="grid gap-2">
              <Label htmlFor="flag-key">Key</Label>
              <Input
                id="flag-key"
                required
                placeholder="e.g. checkout-redesign"
                className="font-mono"
                value={flagKey}
                onChange={(e) => setFlagKey(e.target.value)}
                aria-describedby="flag-key-hint"
              />
              <p id="flag-key-hint" className="text-xs text-muted-foreground">
                Lowercase letters, numbers, dots, dashes and underscores. Your code uses this; it can't be changed later.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="flag-name">Name</Label>
              <Input
                id="flag-name"
                required
                placeholder="e.g. Checkout redesign"
                value={flagName}
                onChange={(e) => setFlagName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="flag-description">Description</Label>
              <Textarea
                id="flag-description"
                placeholder="What changes when this is on?"
                value={flagDescription}
                onChange={(e) => setFlagDescription(e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">Type: boolean (the only type for now).</p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !flagKey.trim() || !flagName.trim()}>
                {isSubmitting ? 'Creating…' : 'Create flag'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleUpdate} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Edit flag</DialogTitle>
              <DialogDescription>
                Key <code className="font-mono text-foreground">{selectedFeature?.key}</code> can't be changed.
              </DialogDescription>
            </DialogHeader>
            {error && <InlineError message={error} onDismiss={() => setError(null)} />}
            <div className="grid gap-2">
              <Label htmlFor="edit-flag-name">Name</Label>
              <Input id="edit-flag-name" required value={flagName} onChange={(e) => setFlagName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-flag-description">Description</Label>
              <Textarea
                id="edit-flag-description"
                value={flagDescription}
                onChange={(e) => setFlagDescription(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !flagName.trim() || editUnchanged}>
                {isSubmitting ? 'Saving…' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Archive flag"
        description={
          <>
            Archive <code className="font-mono text-foreground">{selectedFeature?.key}</code>? It leaves the flag list
            in every environment.
          </>
        }
        onConfirm={handleDelete}
        busy={isSubmitting}
        confirmLabel="Archive flag"
        busyLabel="Archiving…"
        error={error}
        onDismissError={() => setError(null)}
      />

      {activeEnvId && (
        <EvaluationTesterModal
          // Remount per flag so the tester opens on the flag that was clicked.
          key={testerInitialKey ?? '__all__'}
          isOpen={isTesterOpen}
          onClose={() => setIsTesterOpen(false)}
          environmentId={activeEnvId}
          environmentName={activeEnvName || 'Active Environment'}
          features={features}
          initialFeatureKey={testerInitialKey}
        />
      )}
    </div>
  );
};

export default FeatureFlagListPage;
