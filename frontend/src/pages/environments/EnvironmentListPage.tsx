import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layers, Plus, Edit3, Trash2, RefreshCw, Copy, Check, AlertTriangle, ArrowLeft, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { 
  getEnvironments, 
  createEnvironment, 
  updateEnvironment, 
  deleteEnvironment, 
  rotateApiKey 
} from '../../services/environmentService';
import { getProjectByIdWithinOrganization } from '../../services/projectService';
import { getOrganizations } from '../../services/organizationService';
import { type Project, type Environment } from '../../types';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { InlineError } from '@/components/ui/inline-error';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDialog, NameDialog } from '../../components/dialogs';

export const EnvironmentListPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Auth context
  const [currentOrgRole, setCurrentOrgRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');

  // Modals visibility
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isRotateOpen, setIsRotateOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isRevealOpen, setIsRevealOpen] = useState(false);

  // Form inputs
  const [envName, setEnvName] = useState('');
  const [editEnvName, setEditEnvName] = useState('');
  const [selectedEnv, setSelectedEnv] = useState<Environment | null>(null);

  // Reveal properties (one-time raw keys)
  const [revealKey, setRevealKey] = useState<string | null>(null);
  const [revealEnvName, setRevealEnvName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchProjectAndEnvironments = async () => {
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

      // 3. Fetch environments
      const envsResponse = await getEnvironments(projectId);
      setEnvironments(envsResponse.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch environment settings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
    fetchProjectAndEnvironments();
  }, [projectId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !envName.trim() || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await createEnvironment(projectId, envName);
      if (response.data) {
        setRevealKey(response.data.plaintextApiKey);
        setRevealEnvName(response.data.name);
        setEnvName('');
        setIsCreateOpen(false);
        setIsRevealOpen(true);
        // Refresh listing
        await fetchProjectAndEnvironments();
        window.dispatchEvent(new Event('envListChanged'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create environment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !selectedEnv || !editEnvName.trim() || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      await updateEnvironment(projectId, selectedEnv.id, editEnvName);
      setEditEnvName('');
      setSelectedEnv(null);
      setIsEditOpen(false);
      await fetchProjectAndEnvironments();
      window.dispatchEvent(new Event('envListChanged'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename environment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRotate = async () => {
    if (!projectId || !selectedEnv || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await rotateApiKey(projectId, selectedEnv.id);
      if (response.data) {
        setRevealKey(response.data.plaintextApiKey);
        setRevealEnvName(response.data.name);
        setSelectedEnv(null);
        setIsRotateOpen(false);
        setIsRevealOpen(true);
        await fetchProjectAndEnvironments();
        window.dispatchEvent(new Event('envListChanged'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rotate API key.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!projectId || !selectedEnv || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      await deleteEnvironment(projectId, selectedEnv.id);
      setSelectedEnv(null);
      setIsDeleteOpen(false);
      await fetchProjectAndEnvironments();
      window.dispatchEvent(new Event('envListChanged'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to archive environment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = async () => {
    if (!revealKey) return;
    try {
      await navigator.clipboard.writeText(revealKey);
      setCopied(true);
      toast.success('API key copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the key and copy it by hand.");
    }
  };

  const closeReveal = () => {
    setRevealKey(null);
    setRevealEnvName(null);
    setCopied(false);
    setIsRevealOpen(false);
  };

  const isAdmin = currentOrgRole === 'ADMIN';
  const openCreate = () => {
    setEnvName('');
    setError(null);
    setIsCreateOpen(true);
  };
  const dialogOpen = isCreateOpen || isEditOpen || isRotateOpen || isDeleteOpen;
  const formatDate = (value: string) => new Date(value).toLocaleDateString();

  if (isLoading && environments.length === 0) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-56 rounded-lg" />
      </div>
    );
  }

  if (error && environments.length === 0 && !isLoading && !dialogOpen) {
    return (
      <EmptyState
        tone="error"
        icon={AlertTriangle}
        title="Couldn't load environments"
        description={error}
        action={<Button variant="outline" onClick={fetchProjectAndEnvironments}>Try again</Button>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Button variant="link" className="h-auto self-start p-0 text-muted-foreground" onClick={() => navigate('/dashboard')}>
          <ArrowLeft /> All projects
        </Button>
        <PageHeader
          title="Environments"
          description={
            project
              ? `Each environment in ${project.name} has its own API key and flag state.`
              : 'Each environment has its own API key and flag state.'
          }
          actions={
            isAdmin ? (
              <Button onClick={openCreate}>
                <Plus /> New environment
              </Button>
            ) : undefined
          }
        />
      </div>

      {error && !dialogOpen && <InlineError message={error} onDismiss={() => setError(null)} />}

      {environments.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No environments yet"
          description="Add one for each place your code runs, such as Development and Production. Each gets an SDK key."
          action={isAdmin ? <Button variant="outline" onClick={openCreate}><Plus /> New environment</Button> : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>SDK key</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
                <TableHead className="hidden md:table-cell">Updated</TableHead>
                {isAdmin && <TableHead className="w-0"><span className="sr-only">Actions</span></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {environments.map((env) => (
                <TableRow key={env.id}>
                  <TableCell>
                    <div className="font-medium text-foreground">{env.name}</div>
                    <div className="font-mono text-xs text-muted-foreground">{env.id.substring(0, 8)}</div>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
                      <KeyRound className="size-3.5" aria-hidden="true" />
                      {env.apiKeyPrefix}
                      <span aria-hidden="true">••••••••</span>
                      <span className="sr-only">(hidden)</span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{formatDate(env.createdAt)}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{formatDate(env.updatedAt)}</TableCell>
                  {isAdmin && (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedEnv(env);
                            setError(null);
                            setIsRotateOpen(true);
                          }}
                        >
                          <RefreshCw /> Rotate key
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Rename ${env.name}`}
                          onClick={() => {
                            setSelectedEnv(env);
                            setEditEnvName(env.name);
                            setError(null);
                            setIsEditOpen(true);
                          }}
                        >
                          <Edit3 />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Archive ${env.name}`}
                          className="hover:text-destructive"
                          onClick={() => {
                            setSelectedEnv(env);
                            setError(null);
                            setIsDeleteOpen(true);
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        Server SDKs send this key with each evaluation request. Keys are shown once, when they are created or rotated.
      </p>

      <NameDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        title="New environment"
        description="You'll see its API key once, right after it's created."
        label="Environment name"
        placeholder="e.g. Production"
        value={envName}
        onValueChange={setEnvName}
        onSubmit={handleCreate}
        busy={isSubmitting}
        submitLabel="Create environment"
        busyLabel="Creating…"
        error={error}
        onDismissError={() => setError(null)}
      />
      <NameDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        title="Rename environment"
        label="Environment name"
        value={editEnvName}
        onValueChange={setEditEnvName}
        onSubmit={handleUpdate}
        busy={isSubmitting}
        submitDisabled={editEnvName === selectedEnv?.name}
        submitLabel="Save"
        busyLabel="Saving…"
        error={error}
        onDismissError={() => setError(null)}
      />
      <ConfirmDialog
        open={isRotateOpen}
        onOpenChange={setIsRotateOpen}
        title="Rotate API key"
        description={
          <>
            The current key for <strong className="text-foreground">{selectedEnv?.name}</strong> stops working
            immediately. Any service still using it will fail to evaluate flags until you deploy the new key.
          </>
        }
        onConfirm={handleRotate}
        busy={isSubmitting}
        confirmLabel="Rotate key"
        busyLabel="Rotating…"
        error={error}
        onDismissError={() => setError(null)}
      />
      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Archive environment"
        description={
          <>
            Archive <strong className="text-foreground">{selectedEnv?.name}</strong>? It stops serving evaluations
            and disappears from the dashboard.
          </>
        }
        onConfirm={handleDelete}
        busy={isSubmitting}
        confirmLabel="Archive environment"
        busyLabel="Archiving…"
        error={error}
        onDismissError={() => setError(null)}
      />

      <Dialog open={isRevealOpen} onOpenChange={(open) => !open && closeReveal()}>
        <DialogContent
          className="sm:max-w-lg"
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>API key for {revealEnvName}</DialogTitle>
            <DialogDescription>
              Copy it now. This is the only time it is shown, and it can't be recovered later.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="revealed-key">Secret key</Label>
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted p-3">
              <code id="revealed-key" className="grow font-mono text-sm break-all text-foreground select-all">
                {revealKey}
              </code>
              <Button variant="outline" size="icon" onClick={copyToClipboard} aria-label="Copy API key">
                {copied ? <Check className="text-brand" /> : <Copy />}
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={closeReveal}>I've saved it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EnvironmentListPage;
