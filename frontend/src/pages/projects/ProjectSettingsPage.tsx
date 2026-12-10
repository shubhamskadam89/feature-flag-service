import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertTriangle, History } from 'lucide-react';
import { toast } from 'sonner';
import { getProjectByIdWithinOrganization, updateProject, deleteProject } from '../../services/projectService';
import { type Project } from '../../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { InlineError } from '@/components/ui/inline-error';
import { ConfirmDialog } from '../../components/dialogs';

export const ProjectSettingsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [projectName, setProjectName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmArchive, setShowConfirmArchive] = useState(false);

  const fetchProjectDetails = async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await getProjectByIdWithinOrganization(projectId);
      if (response.data) {
        setProject(response.data);
        setProjectName(response.data.name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load project details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
    fetchProjectDetails();
  }, [projectId]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !projectName.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      const response = await updateProject(projectId, projectName);
      if (response.data) {
        setProject(response.data);
        setProjectName(response.data.name);
        toast.success('Project renamed');
        // Dispatch event to trigger breadcrumb context update in Layout
        window.dispatchEvent(new Event('projectChanged'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update project.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!projectId) return;
    setIsArchiving(true);
    setError(null);
    try {
      await deleteProject(projectId);
      setShowConfirmArchive(false);
      
      // Clear active project context from localStorage
      localStorage.removeItem('activeProjectId');
      localStorage.removeItem('activeProjectName');
      
      // Dispatch events to let layout know project is gone
      window.dispatchEvent(new Event('projectChanged'));
      
      // Navigate to projects list page
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to archive project.');
    } finally {
      setIsArchiving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex max-w-2xl flex-col gap-6" aria-busy="true">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-40 rounded-lg" />
        <Skeleton className="h-40 rounded-lg" />
      </div>
    );
  }

  if (error && !project) {
    return (
      <EmptyState
        tone="error"
        icon={AlertTriangle}
        title="Couldn't load project settings"
        description={error}
        action={<Button variant="outline" onClick={fetchProjectDetails}>Try again</Button>}
        className="max-w-2xl"
      />
    );
  }

  const unchanged = !projectName.trim() || projectName === project?.name;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title="Project settings" description={project?.name} />

      {error && !showConfirmArchive && <InlineError message={error} onDismiss={() => setError(null)} />}

      <Card className="gap-0 p-0">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold text-foreground">General</h2>
        </div>
        <form onSubmit={handleUpdate} className="flex flex-col gap-4 p-5">
          <div className="grid gap-2">
            <Label htmlFor="project-name">Project name</Label>
            <Input
              id="project-name"
              required
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={isSaving || unchanged}>
              {isSaving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="gap-0 border-destructive/40 p-0">
        <div className="flex items-center gap-2 border-b border-destructive/30 px-5 py-4 text-destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <h2 className="font-semibold">Danger zone</h2>
        </div>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-foreground">Archive this project</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              Archived projects disappear from the dashboard and stop serving flag evaluations.
            </p>
          </div>
          <Button variant="destructive" className="shrink-0" onClick={() => setShowConfirmArchive(true)}>
            Archive project
          </Button>
        </div>
      </Card>

      <div className="flex items-start gap-3 border-t border-border pt-5 text-sm text-muted-foreground">
        <History className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p className="max-w-xl">
          Renaming or archiving a project writes an entry to the organization's audit log under your name.
        </p>
      </div>

      <ConfirmDialog
        open={showConfirmArchive}
        onOpenChange={setShowConfirmArchive}
        title="Archive project"
        description={
          <>
            Archive <strong className="text-foreground">{project?.name}</strong>? You'll be taken back to the dashboard.
          </>
        }
        onConfirm={handleArchive}
        busy={isArchiving}
        confirmLabel="Archive project"
        busyLabel="Archiving…"
        error={error}
        onDismissError={() => setError(null)}
      />
    </div>
  );
};

export default ProjectSettingsPage;
