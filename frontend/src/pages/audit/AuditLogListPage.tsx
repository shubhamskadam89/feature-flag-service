import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { History, ChevronDown, ChevronLeft, ChevronRight, RefreshCw, AlertTriangle, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';
import { getProjectByIdWithinOrganization } from '../../services/projectService';
import { getEnvironmentAuditLogs } from '../../services/auditService';
import { type Project, type AuditLog } from '../../types';

export const AuditLogListPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<Project | null>(null);
  
  // Environment Context
  const [activeEnvId, setActiveEnvId] = useState<string | null>(null);
  const [activeEnvName, setActiveEnvName] = useState<string | null>(null);

  // Audit Logs State
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const fetchEnvContext = () => {
    const envId = localStorage.getItem('activeEnvironmentId');
    const envName = localStorage.getItem('activeEnvironmentName');
    setActiveEnvId(envId);
    setActiveEnvName(envName);
    // Reset page and clear previous environment's data on environment switch
    setPage(0);
    setLogs([]);
  };

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchEnvContext();
    window.addEventListener('envChanged', fetchEnvContext);
    return () => window.removeEventListener('envChanged', fetchEnvContext);
  }, []);

  const loadProjectDetails = async () => {
    if (!projectId) return;
    try {
      const response = await getProjectByIdWithinOrganization(projectId);
      if (response.data) {
        setProject(response.data);
      }
    } catch (err) {
      console.error('Failed to load project details for audit logs', err);
    }
  };

  const loadAuditLogs = async () => {
    if (!activeEnvId) {
      setLogs([]);
      setTotalPages(1);
      setTotalElements(0);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const response = await getEnvironmentAuditLogs(activeEnvId, page, 15);
      if (response.data) {
        setLogs(response.data.content || []);
        setTotalPages(response.data.totalPages || 1);
        setTotalElements(response.data.totalElements || 0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit logs.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    /* eslint-disable react-hooks/exhaustive-deps */
    loadProjectDetails();
  }, [projectId]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
    loadAuditLogs();
  }, [activeEnvId, page]);

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'PROJECT_CREATED': return 'Project created';
      case 'PROJECT_UPDATED': return 'Project updated';
      case 'PROJECT_DELETED': return 'Project deleted';
      case 'ENVIRONMENT_CREATED': return 'Environment created';
      case 'ENVIRONMENT_UPDATED': return 'Environment updated';
      case 'ENVIRONMENT_DELETED': return 'Environment deleted';
      case 'FEATURE_CREATED': return 'Feature flag created';
      case 'FEATURE_UPDATED': return 'Feature flag updated';
      case 'FEATURE_DELETED': return 'Feature flag deleted';
      case 'FEATURE_TOGGLED': return 'Feature flag toggled';
      case 'API_KEY_CREATED': return 'API key created';
      case 'API_KEY_ROTATED': return 'API key rotated';
      default: 
        return action.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());
    }
  };

  const formatValue = (value: string | undefined): { text: string; isToggle: boolean; enabled?: boolean } => {
    if (!value) return { text: '—', isToggle: false };
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed === 'object' && parsed !== null && 'enabled' in parsed) {
        return { 
          text: parsed.enabled ? 'ON' : 'OFF', 
          isToggle: true, 
          enabled: parsed.enabled 
        };
      }
      return { text: JSON.stringify(parsed, null, 2), isToggle: false };
    } catch {
      return { text: value, isToggle: false };
    }
  };

  const renderChanges = (log: AuditLog) => {
    const oldFmt = formatValue(log.oldValue);
    const newFmt = formatValue(log.newValue);

    if (oldFmt.isToggle && newFmt.isToggle) {
      return (
        <span className="inline-flex items-center gap-2 font-mono text-xs">
          <ToggleChip enabled={!!oldFmt.enabled} />
          <span aria-label="changed to" className="text-muted-foreground">→</span>
          <ToggleChip enabled={!!newFmt.enabled} />
        </span>
      );
    }
    if (!log.oldValue && log.newValue) return <span className="text-sm text-muted-foreground">Created</span>;
    if (log.oldValue && !log.newValue) return <span className="text-sm text-muted-foreground">Removed</span>;
    return <span className="text-sm text-muted-foreground">Details changed</span>;
  };

  const kindDot = (action: string) =>
    action.includes('DELETED') ? 'bg-conflict' : action.includes('CREATED') ? 'bg-brand' : 'bg-caution';

  const refreshButton = activeEnvId ? (
    <Button variant="outline" onClick={loadAuditLogs} disabled={isLoading}>
      <RefreshCw className={cn(isLoading && 'animate-spin')} /> Refresh
    </Button>
  ) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Audit log"
        description={
          activeEnvName
            ? `Every change to ${project?.name ?? 'this project'} in ${activeEnvName}: who, what and when.`
            : 'Every change in an environment: who, what and when.'
        }
        actions={refreshButton}
      />

      {error && logs.length > 0 && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <span>Couldn't refresh the audit log: {error}</span>
          <Button variant="outline" size="sm" onClick={loadAuditLogs}>Try again</Button>
        </div>
      )}

      {!activeEnvId && !isLoading ? (
        <EmptyState
          icon={Layers}
          title="Choose an environment"
          description="The audit log is kept per environment. Pick one in the top bar."
        />
      ) : isLoading && logs.length === 0 ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : error && logs.length === 0 ? (
        <EmptyState
          tone="error"
          icon={AlertTriangle}
          title="Couldn't load the audit log"
          description={error}
          action={<Button variant="outline" onClick={loadAuditLogs}>Try again</Button>}
        />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="Nothing recorded yet"
          description="Flag changes, renames and key rotations in this environment will show up here."
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h2 className="text-sm font-semibold text-foreground">{activeEnvName}</h2>
              <span className="text-sm text-muted-foreground tabular-nums">{totalElements} events</span>
            </div>
            <ol className="divide-y divide-border">
              {logs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                const detailsId = `audit-details-${log.id}`;
                return (
                  <li key={log.id}>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={detailsId}
                      onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      className="flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                    >
                      <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', kindDot(log.action))} />
                      <span className="grid min-w-0 flex-1 gap-1">
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-medium text-foreground">{getActionLabel(log.action)}</span>
                          {renderChanges(log)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {log.userName || log.userEmail || 'System'} ·{' '}
                          <time dateTime={log.createdAt}>{new Date(log.createdAt).toLocaleString()}</time>
                        </span>
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn('mt-1 size-4 shrink-0 text-muted-foreground transition-transform', isExpanded && 'rotate-180')}
                      />
                    </button>
                    {isExpanded && (
                      <div id={detailsId} className="grid gap-4 border-t border-border bg-muted px-5 py-4 md:grid-cols-2">
                        <ValueBlock label="Before" value={log.oldValue ? formatValue(log.oldValue).text : null} />
                        <ValueBlock label="After" value={log.newValue ? formatValue(log.newValue).text : null} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {totalPages > 1 && (
            <nav aria-label="Audit log pages" className="flex items-center justify-between">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0 || isLoading}>
                <ChevronLeft /> Newer
              </Button>
              <span className="text-sm text-muted-foreground tabular-nums">
                Page {page + 1} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1 || isLoading}
              >
                Older <ChevronRight />
              </Button>
            </nav>
          )}
        </>
      )}

      <p className="text-sm text-muted-foreground">
        Entries can't be edited or deleted. API key values are never written to the log.
      </p>
    </div>
  );
};

export default AuditLogListPage;

const ToggleChip: React.FC<{ enabled: boolean }> = ({ enabled }) => (
  <span
    className={cn(
      'rounded-sm border px-1.5 py-0.5',
      enabled ? 'border-brand/40 bg-brand/10 text-brand' : 'border-border text-muted-foreground',
    )}
  >
    {enabled ? 'on' : 'off'}
  </span>
);

const ValueBlock: React.FC<{ label: string; value: string | null }> = ({ label, value }) => (
  <div className="grid gap-1.5">
    <span className="text-xs font-medium text-muted-foreground">{label}</span>
    <pre className="max-h-48 overflow-auto rounded-md border border-border bg-surface p-3 font-mono text-xs text-foreground">
      {value ?? '—'}
    </pre>
  </div>
);
