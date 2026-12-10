import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ArrowRight, Edit3, Trash2, Folder, AlertTriangle } from 'lucide-react';
import { getProjects, createProject, updateProject, deleteProject } from '../../services/projectService';
import { getOrganizations } from '../../services/organizationService';
import { type Project } from '../../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { InlineError } from '@/components/ui/inline-error';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ConfirmDialog, NameDialog } from '../../components/dialogs';

export const ProjectListPage: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Organization Context Role
  const [currentOrgRole, setCurrentOrgRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');

  // Modals & Forms State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [projectName, setProjectName] = useState('');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProjectsAndRole = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const activeOrgId = localStorage.getItem('activeOrgId');
      if (!activeOrgId) {
        setProjects([]);
        return;
      }

      // Fetch role context
      const orgsResponse = await getOrganizations();
      const currentOrg = orgsResponse.data.find(org => org.id === activeOrgId);
      if (currentOrg) {
        setCurrentOrgRole(currentOrg.role);
      }

      // Fetch projects
      const response = await getProjects();
      setProjects(response.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch projects.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchProjectsAndRole();

    // Listen to org switches from layout
    window.addEventListener('orgChanged', fetchProjectsAndRole);
    return () => window.removeEventListener('orgChanged', fetchProjectsAndRole);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim() || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      await createProject(projectName);
      setProjectName('');
      setIsCreateOpen(false);
      fetchProjectsAndRole();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !projectName.trim() || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      await updateProject(selectedProject.id, projectName);
      setProjectName('');
      setIsEditOpen(false);
      fetchProjectsAndRole();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename project.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedProject || currentOrgRole !== 'ADMIN') return;
    setIsSubmitting(true);
    setError(null);
    try {
      await deleteProject(selectedProject.id);
      setIsDeleteOpen(false);
      fetchProjectsAndRole();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter projects by search query
  const filteredProjects = projects.filter(proj => 
    proj.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isAdmin = currentOrgRole === 'ADMIN';
  const openCreate = () => {
    setProjectName('');
    setError(null);
    setIsCreateOpen(true);
  };
  const openProject = (project: Project) => {
    localStorage.setItem('activeProjectId', project.id);
    localStorage.setItem('activeProjectName', project.name);
    navigate(`/projects/${project.id}/flags`);
  };
  const dialogOpen = isCreateOpen || isEditOpen || isDeleteOpen;

  const createButton = isAdmin ? (
    <Button onClick={openCreate}>
      <Plus /> New project
    </Button>
  ) : (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* aria-disabled, not disabled: the button stays focusable and hoverable,
            so keyboard and pointer users both get the tooltip explaining why. */}
        <Button aria-disabled className="cursor-not-allowed opacity-50" onClick={(e) => e.preventDefault()}>
          <Plus /> New project
        </Button>
      </TooltipTrigger>
      <TooltipContent>Only organization admins can create projects</TooltipContent>
    </Tooltip>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Projects"
        description="Each project keeps its own environments, flags and audit history."
        actions={createButton}
      />

      {error && !dialogOpen && projects.length > 0 && (
        <InlineError message={error} onDismiss={() => setError(null)} />
      )}

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          aria-label="Search projects"
          placeholder="Search projects…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-44 rounded-lg" />
          ))}
        </div>
      ) : error && projects.length === 0 ? (
        <EmptyState
          tone="error"
          icon={AlertTriangle}
          title="Couldn't load projects"
          description={error}
          action={<Button variant="outline" onClick={fetchProjectsAndRole}>Try again</Button>}
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={Folder}
          title={searchQuery ? 'No projects match your search' : 'No projects yet'}
          description={searchQuery ? undefined : 'Create a project to start adding environments and flags.'}
          action={!searchQuery && isAdmin ? <Button variant="outline" onClick={openCreate}><Plus /> New project</Button> : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <Card key={project.id} className="group gap-4 p-5 transition-colors hover:border-control-off">
              <div className="flex items-start justify-between gap-2">
                <h2 className="truncate text-xl text-foreground">{project.name}</h2>
                {isAdmin && (
                  <div className="flex shrink-0 gap-1 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Rename ${project.name}`}
                      onClick={() => {
                        setSelectedProject(project);
                        setProjectName(project.name);
                        setError(null);
                        setIsEditOpen(true);
                      }}
                    >
                      <Edit3 />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${project.name}`}
                      className="hover:text-destructive"
                      onClick={() => {
                        setSelectedProject(project);
                        setError(null);
                        setIsDeleteOpen(true);
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Badge variant="secondary" className="font-mono">{project.featureCount || 0} flags</Badge>
                <Badge variant="secondary" className="font-mono">{project.environmentCount || 0} environments</Badge>
              </div>
              <Button variant="outline" className="mt-auto justify-between" onClick={() => openProject(project)}>
                Open project
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      <NameDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        title="New project"
        description="Projects start empty. Add environments and flags next."
        label="Project name"
        placeholder="e.g. Core Checkout"
        value={projectName}
        onValueChange={setProjectName}
        onSubmit={handleCreate}
        busy={isSubmitting}
        submitLabel="Create project"
        busyLabel="Creating…"
        error={error}
        onDismissError={() => setError(null)}
      />
      <NameDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        title="Rename project"
        label="Project name"
        value={projectName}
        onValueChange={setProjectName}
        onSubmit={handleUpdate}
        busy={isSubmitting}
        submitDisabled={projectName === selectedProject?.name}
        submitLabel="Save"
        busyLabel="Saving…"
        error={error}
        onDismissError={() => setError(null)}
      />
      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete project"
        description={
          <>
            Delete <strong className="text-foreground">{selectedProject?.name}</strong>? It disappears from every view,
            along with its environments and flags.
          </>
        }
        onConfirm={handleDelete}
        busy={isSubmitting}
        confirmLabel="Delete project"
        busyLabel="Deleting…"
        error={error}
        onDismissError={() => setError(null)}
      />
    </div>
  );
};

export default ProjectListPage;
