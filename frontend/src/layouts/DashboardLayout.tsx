import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Grid,
  Flag,
  Layers,
  Settings,
  History,
  HelpCircle,
  BookOpen,
  ChevronDown,
  Plus,
  Trash2,
  Edit3,
  LogOut,
  Menu,
} from 'lucide-react';
import { getOrganizations, createOrganization, updateOrganization, deleteOrganization } from '../services/organizationService';
import { getProjects } from '../services/projectService';
import { getEnvironments } from '../services/environmentService';
import { type Organization, type Project, type Environment } from '../types';
import { ThemeToggle } from '../components/ThemeToggle';
import { Logo } from '../components/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { InlineError } from '@/components/ui/inline-error';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';

const initials = (name?: string) =>
  name ? name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() : 'U';

// Production reads as risky, staging as caution, everything else as safe.
const envDotClass = (name?: string) => {
  const n = name?.toLowerCase() ?? '';
  if (n.includes('prod')) return 'bg-conflict';
  if (n.includes('stag')) return 'bg-caution';
  return 'bg-highlight';
};

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeTab: 'projects' | 'flags' | 'environments' | 'settings' | 'audit';
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, activeTab }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = usePrefersReducedMotion();

  const [user] = useState<{ name: string; email: string }>(() => {
    const savedUserStr = localStorage.getItem('user');
    if (savedUserStr) {
      try {
        return JSON.parse(savedUserStr);
      } catch {
        return { name: 'Developer User', email: 'dev@flags.dev' };
      }
    }
    return { name: 'Developer User', email: 'dev@flags.dev' };
  });

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrg, setActiveOrg] = useState<Organization | null>(null);

  // Project Switcher States
  const { projectId } = useParams<{ projectId?: string }>();
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  // Environment Switcher States
  const [environmentsList, setEnvironmentsList] = useState<Environment[]>([]);
  const [activeEnv, setActiveEnv] = useState<Environment | null>(null);

  // Modals & UI States
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Organization Modals
  const [isCreateOrgOpen, setIsCreateOrgOpen] = useState(false);
  const [isEditOrgOpen, setIsEditOrgOpen] = useState(false);
  const [isDeleteOrgConfirmOpen, setIsDeleteOrgConfirmOpen] = useState(false);

  const [newOrgName, setNewOrgName] = useState('');
  const [editOrgName, setEditOrgName] = useState('');
  const [orgError, setOrgError] = useState<string | null>(null);
  const [isOrgLoading, setIsOrgLoading] = useState(false);

  const fetchProjects = async () => {
    try {
      const response = await getProjects();
      if (response.data) {
        setProjectsList(response.data);
        if (projectId) {
          const found = response.data.find(p => p.id === projectId);
          if (found) {
            setActiveProject(found);
            localStorage.setItem('activeProjectId', found.id);
            localStorage.setItem('activeProjectName', found.name);
          } else {
            setActiveProject(null);
          }
        } else {
          setActiveProject(null);
        }
      }
    } catch (err) {
      console.error('Failed to fetch projects in DashboardLayout', err);
    }
  };

  const fetchEnvironments = async (projId: string) => {
    try {
      const response = await getEnvironments(projId);
      if (response.data) {
        setEnvironmentsList(response.data);
        if (response.data.length > 0) {
          const storedEnvId = localStorage.getItem('activeEnvironmentId');
          const found = response.data.find(e => e.id === storedEnvId) || response.data[0];
          setActiveEnv(found);
          localStorage.setItem('activeEnvironmentId', found.id);
          localStorage.setItem('activeEnvironmentName', found.name);
        } else {
          setActiveEnv(null);
          localStorage.removeItem('activeEnvironmentId');
          localStorage.removeItem('activeEnvironmentName');
        }
        // Dispatch event to let child components know active environment updated
        window.dispatchEvent(new Event('envChanged'));
      }
    } catch (err) {
      console.error('Failed to load environments in DashboardLayout', err);
    }
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
    fetchProjects();
    if (projectId) {
      fetchEnvironments(projectId);
    } else {
      setEnvironmentsList([]);
      setActiveEnv(null);
      localStorage.removeItem('activeEnvironmentId');
      localStorage.removeItem('activeEnvironmentName');
    }

    const handleRefreshEnvs = () => {
      if (projectId) fetchEnvironments(projectId);
    };

    window.addEventListener('orgChanged', fetchProjects);
    window.addEventListener('projectChanged', fetchProjects);
    window.addEventListener('envListChanged', handleRefreshEnvs);
    return () => {
      window.removeEventListener('orgChanged', fetchProjects);
      window.removeEventListener('projectChanged', fetchProjects);
      window.removeEventListener('envListChanged', handleRefreshEnvs);
    };
  }, [projectId]);

  const fetchOrgs = async (selectOrgId?: string) => {
    setIsOrgLoading(true);
    setOrgError(null);
    try {
      const response = await getOrganizations();
      if (response.data && response.data.length > 0) {
        setOrganizations(response.data);

        // Find selected organization
        const storedOrgId = selectOrgId || localStorage.getItem('activeOrgId');
        const found = response.data.find(org => org.id === storedOrgId) || response.data[0];

        setActiveOrg(found);
        localStorage.setItem('activeOrgId', found.id);

        // Dispatch custom event to notify nested components of org change
        window.dispatchEvent(new Event('orgChanged'));
      } else {
        setOrganizations([]);
        setActiveOrg(null);
        localStorage.removeItem('activeOrgId');
        setIsCreateOrgOpen(true);
      }
    } catch (err) {
      setOrgError(err instanceof Error ? err.message : 'Failed to fetch organizations.');
    } finally {
      setIsOrgLoading(false);
    }
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchOrgs();
  }, []);

  const handleOrgSwitch = (org: Organization) => {
    setActiveOrg(org);
    localStorage.setItem('activeOrgId', org.id);
    // Dispatch custom event to notify nested components
    window.dispatchEvent(new Event('orgChanged'));
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    setIsOrgLoading(true);
    setOrgError(null);
    try {
      const response = await createOrganization(newOrgName);
      setNewOrgName('');
      setIsCreateOrgOpen(false);
      await fetchOrgs(response.data.id);
    } catch (err) {
      setOrgError(err instanceof Error ? err.message : 'Failed to create organization.');
    } finally {
      setIsOrgLoading(false);
    }
  };

  const handleRenameOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg || !editOrgName.trim()) return;
    setIsOrgLoading(true);
    setOrgError(null);
    try {
      await updateOrganization(activeOrg.id, editOrgName);
      setEditOrgName('');
      setIsEditOrgOpen(false);
      await fetchOrgs(activeOrg.id);
    } catch (err) {
      setOrgError(err instanceof Error ? err.message : 'Failed to rename organization.');
    } finally {
      setIsOrgLoading(false);
    }
  };

  const handleDeleteOrg = async () => {
    if (!activeOrg) return;
    setIsOrgLoading(true);
    setOrgError(null);
    try {
      await deleteOrganization(activeOrg.id);
      setIsDeleteOrgConfirmOpen(false);
      localStorage.removeItem('activeOrgId');
      await fetchOrgs();
    } catch (err) {
      setOrgError(err instanceof Error ? err.message : 'Failed to delete organization.');
    } finally {
      setIsOrgLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('activeOrgId');
    navigate('/login');
  };

  const navItems = [
    { key: 'projects', label: 'Projects', icon: Grid, path: '/dashboard' },
    { key: 'flags', label: 'Feature Flags', icon: Flag, path: projectId ? `/projects/${projectId}/flags` : '/dashboard' },
    { key: 'environments', label: 'Environments', icon: Layers, path: projectId ? `/projects/${projectId}/environments` : '/dashboard' },
    { key: 'settings', label: 'Settings', icon: Settings, path: projectId ? `/projects/${projectId}/settings` : '/dashboard' },
    { key: 'audit', label: 'Audit Logs', icon: History, path: projectId ? `/projects/${projectId}/audit-logs` : '/dashboard' },
  ] as const;

  const switcherClass =
    'h-9 gap-1.5 border-border bg-surface px-3 font-mono text-xs font-semibold hover:border-control-off';

  const sidebarContents = (
    <div className="flex h-full flex-col px-4 py-6">
      <a href="/" className="mb-9 block px-2">
        <Logo className="h-6" />
        <span className="label-mono mt-1 block">release console</span>
      </a>

      <nav aria-label="Dashboard" className="flex grow flex-col gap-0.5">
        {navItems.map((item) => {
          const isActive = activeTab === item.key;
          const isDisabled = item.key !== 'projects' && !projectId;
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              disabled={isDisabled}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                setIsMobileMenuOpen(false);
                navigate(item.path);
              }}
              className={cn(
                'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                isActive
                  ? 'bg-surface font-semibold text-foreground'
                  : 'text-muted-foreground hover:bg-surface hover:text-foreground',
                isDisabled && 'cursor-not-allowed opacity-40 hover:bg-transparent hover:text-muted-foreground',
              )}
            >
              <Icon className={cn('size-4', isActive && 'text-highlight')} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-4 border-t border-border pt-4">
        <div className="flex gap-4 px-2 text-xs text-muted-foreground">
          <a
            href="https://github.com/shubhamskadam89/feature-flag-service/issues"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <HelpCircle className="size-3.5" aria-hidden="true" /> Support
          </a>
          <a
            href="https://github.com/shubhamskadam89/feature-flag-service#readme"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <BookOpen className="size-3.5" aria-hidden="true" /> Docs
          </a>
        </div>
        <div className="flex items-center gap-3 px-1">
          <div className="grid size-8 shrink-0 place-items-center rounded-full bg-highlight font-mono text-xs font-bold text-on-highlight">
            {initials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-foreground">{user?.name}</div>
            <div className="truncate font-mono text-xs text-muted-foreground">{user?.email}</div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            aria-label="Log out"
            className="text-muted-foreground hover:bg-surface hover:text-foreground"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen bg-background font-sans text-foreground antialiased">
      {/* Mobile sidebar */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="surface-ink w-60 gap-0 border-border bg-surface-sidebar p-0 sm:max-w-60">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {sidebarContents}
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar */}
      <aside className="surface-ink fixed top-0 bottom-0 left-0 z-30 hidden w-60 border-r border-border bg-surface-sidebar md:block">
        {sidebarContents}
      </aside>

      <div className="relative flex min-h-screen min-w-0 grow flex-col md:ml-60">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="md:hidden"
            >
              <Menu className="size-4" />
            </Button>

            {/* Organization switcher */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className={switcherClass} aria-label="Switch organization">
                  <span className="max-w-28 truncate">{activeOrg?.name || 'Loading…'}</span>
                  <ChevronDown className="size-3 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60">
                <DropdownMenuLabel className="label-mono">Organizations</DropdownMenuLabel>
                {organizations.map((org) => (
                  <DropdownMenuItem
                    key={org.id}
                    onSelect={() => handleOrgSwitch(org)}
                    className={cn('justify-between', org.id === activeOrg?.id && 'font-semibold')}
                  >
                    <span className="truncate">{org.name}</span>
                    <Badge variant="outline" className="font-mono text-xs">{org.role}</Badge>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    setOrgError(null);
                    setIsCreateOrgOpen(true);
                  }}
                >
                  <Plus /> Create organization
                </DropdownMenuItem>
                {activeOrg?.role === 'ADMIN' && (
                  <>
                    <DropdownMenuItem
                      onSelect={() => {
                        setOrgError(null);
                        setEditOrgName(activeOrg.name);
                        setIsEditOrgOpen(true);
                      }}
                    >
                      <Edit3 /> Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => {
                        setOrgError(null);
                        setIsDeleteOrgConfirmOpen(true);
                      }}
                    >
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <span className="text-muted-foreground" aria-hidden="true">/</span>

            {/* Project switcher */}
            {projectsList.length > 0 ? (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className={switcherClass} aria-label="Switch project">
                    <span className="max-w-32 truncate">{activeProject?.name || 'Select project'}</span>
                    <ChevronDown className="size-3 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-60">
                  <DropdownMenuLabel className="label-mono">Projects</DropdownMenuLabel>
                  {projectsList.map((p) => (
                    <DropdownMenuItem
                      key={p.id}
                      onSelect={() => {
                        const currentTab = activeTab === 'projects' ? 'flags' : activeTab;
                        navigate(`/projects/${p.id}/${currentTab}`);
                      }}
                      className={cn(p.id === activeProject?.id && 'font-semibold')}
                    >
                      {p.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="outline" className={switcherClass} onClick={() => navigate('/dashboard')}>
                Select project
              </Button>
            )}

            {/* Environment switcher */}
            {projectId && environmentsList.length > 0 && (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className={switcherClass} aria-label="Switch environment">
                    <span className={cn('size-2 rounded-full', envDotClass(activeEnv?.name))} aria-hidden="true" />
                    <span className="max-w-28 truncate">{activeEnv?.name || '—'}</span>
                    <ChevronDown className="size-3 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuLabel className="label-mono">Environments</DropdownMenuLabel>
                  {environmentsList.map((e) => (
                    <DropdownMenuItem
                      key={e.id}
                      onSelect={() => {
                        setActiveEnv(e);
                        localStorage.setItem('activeEnvironmentId', e.id);
                        localStorage.setItem('activeEnvironmentName', e.name);
                        window.dispatchEvent(new Event('envChanged'));
                      }}
                      className={cn(e.id === activeEnv?.id && 'font-semibold')}
                    >
                      <span className={cn('size-1.5 shrink-0 rounded-full', envDotClass(e.name))} aria-hidden="true" />
                      {e.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {activeOrg && (
              <Badge variant="outline" className="hidden font-mono text-xs sm:inline-flex">
                {activeOrg.role}
              </Badge>
            )}
            <ThemeToggle />
            <div
              className="grid size-9 place-items-center rounded-full bg-highlight font-mono text-xs font-bold text-on-highlight"
              aria-hidden="true"
            >
              {initials(user?.name)}
            </div>
          </div>
        </header>

        <main className="relative mx-auto w-full max-w-screen-2xl grow overflow-y-auto p-4 sm:p-6 lg:p-10">
          {orgError && !isCreateOrgOpen && !isEditOrgOpen && !isDeleteOrgConfirmOpen && (
            <InlineError message={orgError} onDismiss={() => setOrgError(null)} className="mb-6" />
          )}
          <motion.div
            key={location.pathname}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Create organization */}
      <Dialog open={isCreateOrgOpen} onOpenChange={setIsCreateOrgOpen}>
        <DialogContent className="sm:max-w-sm">
          <form onSubmit={handleCreateOrg} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Create organization</DialogTitle>
              <DialogDescription>
                Organizations hold projects, team members and their environments.
              </DialogDescription>
            </DialogHeader>
            {orgError && <InlineError message={orgError} onDismiss={() => setOrgError(null)} />}
            <div className="grid gap-2">
              <Label htmlFor="new-org-name">Organization name</Label>
              <Input
                id="new-org-name"
                required
                placeholder="e.g. Acme Corp"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOrgOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isOrgLoading}>
                {isOrgLoading ? 'Creating…' : 'Create organization'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rename organization */}
      <Dialog open={isEditOrgOpen} onOpenChange={setIsEditOrgOpen}>
        <DialogContent className="sm:max-w-sm">
          <form onSubmit={handleRenameOrg} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Rename organization</DialogTitle>
              <DialogDescription>Members see the new name straight away.</DialogDescription>
            </DialogHeader>
            {orgError && <InlineError message={orgError} onDismiss={() => setOrgError(null)} />}
            <div className="grid gap-2">
              <Label htmlFor="edit-org-name">New name</Label>
              <Input
                id="edit-org-name"
                required
                value={editOrgName}
                onChange={(e) => setEditOrgName(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOrgOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isOrgLoading}>
                {isOrgLoading ? 'Renaming…' : 'Rename'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete organization */}
      <Dialog open={isDeleteOrgConfirmOpen} onOpenChange={setIsDeleteOrgConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete organization</DialogTitle>
            <DialogDescription>
              Delete <strong className="text-foreground">{activeOrg?.name}</strong>? This cannot be undone. Its
              projects, environments, API keys and flags are deleted with it.
            </DialogDescription>
          </DialogHeader>
          {orgError && <InlineError message={orgError} onDismiss={() => setOrgError(null)} />}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOrgConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteOrg} disabled={isOrgLoading}>
              {isOrgLoading ? 'Deleting…' : 'Delete permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DashboardLayout;
