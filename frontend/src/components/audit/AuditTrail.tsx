import React, { useEffect, useState, useCallback } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { auditApi } from '@services/api';
import { FieldDiff } from './FieldDiff';
import { Download, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  changes: Record<string, { before: unknown; after: unknown }>;
  description?: string;
  createdAt: string;
}

interface AuditTrailProps {
  entityType: string;
  entityId: string;
  showExport?: boolean;
  maxHeight?: string;
}

export const AuditTrail: React.FC<AuditTrailProps> = ({
  entityType,
  entityId,
  showExport = false,
  maxHeight = '600px',
}) => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await auditApi.getEntityLogs(entityType, entityId);
      setLogs(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError((err as any).response?.data?.message || 'Failed to load audit trail');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const toggleExpanded = (logId: string) => {
    const newExpanded = new Set(expandedLogs);
    if (newExpanded.has(logId)) {
      newExpanded.delete(logId);
    } else {
      newExpanded.add(logId);
    }
    setExpandedLogs(newExpanded);
  };

  const exportAuditTrail = () => {
    const csv = generateCSV(logs);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-trail-${entityType}-${entityId}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const generateCSV = (logs: AuditLog[]) => {
    const headers = ['Date', 'Action', 'Description', 'Changes'];
    const rows = logs.map((log) => [
      new Date(log.createdAt).toISOString(),
      log.action,
      log.description || '',
      Object.keys(log.changes || {})
        .map((key) => `${key}: ${log.changes[key].before} → ${log.changes[key].after}`)
        .join('; '),
    ]);

    return [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
  };

  const getActionIcon = (action: string) => {
    switch (action.toLowerCase()) {
      case 'create':
        return (
          <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
            <span className="text-success font-bold text-lg">+</span>
          </div>
        );
      case 'update':
        return (
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-primary font-bold text-lg">✎</span>
          </div>
        );
      case 'delete':
        return (
          <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
            <span className="text-destructive font-bold text-lg">×</span>
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-full bg-muted/10 flex items-center justify-center">
            <span className="text-muted-foreground font-bold text-lg">•</span>
          </div>
        );
    }
  };

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'create':
        return 'text-success';
      case 'update':
        return 'text-primary';
      case 'delete':
        return 'text-destructive';
      default:
        return 'text-muted-foreground';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary/20"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/30 rounded-lg">
        <AlertCircle className="w-5 h-5 text-destructive" />
        <p className="text-destructive">{error}</p>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No audit history available for this item.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showExport && (
        <div className="flex justify-end">
          <Button
            onClick={exportAuditTrail}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Audit Trail
          </Button>
        </div>
      )}

      <div className="relative" style={{ maxHeight, overflowY: 'auto' }}>
        {/* Timeline line */}
        <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-muted/10"></div>

        <div className="space-y-6">
          {logs.map((log) => (
            <div key={log.id} className="relative pl-16">
              {/* Timeline dot */}
              <div className="absolute left-0">{getActionIcon(log.action)}</div>

              {/* Log content */}
              <div className="bg-card border border-border rounded-lg p-4 shadow-sm">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className={`font-semibold ${getActionColor(log.action)} capitalize`}>
                      {log.action}
                    </span>
                    <span className="text-muted-foreground text-sm ml-2">
                      {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  {log.changes && Object.keys(log.changes).length > 0 && (
                    <Button
                      onClick={() => toggleExpanded(log.id)}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
                    >
                      {expandedLogs.has(log.id) ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </Button>
                  )}
                </div>

                {log.description && <p className="text-muted-foreground text-sm mb-3">{log.description}</p>}

                {log.action === 'create' && log.newValues && (
                  <div className="bg-success/10 border border-success/30 rounded p-3 text-sm">
                    <p className="text-success font-medium mb-2">Initial values:</p>
                    <div className="space-y-1">
                      {Object.entries(log.newValues).map(([key, value]) => {
                        if (key === 'id' || value === null || value === undefined) return null;
                        return (
                          <div key={key} className="flex gap-2">
                            <span className="text-muted-foreground font-medium">{key}:</span>
                            <span className="text-success">
                              {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {log.changes && Object.keys(log.changes).length > 0 && expandedLogs.has(log.id) && (
                  <div className="mt-3 bg-muted/10 rounded p-3">
                    <p className="text-muted-foreground font-medium text-sm mb-2">Changes:</p>
                    <div className="space-y-1">
                      {Object.entries(log.changes).map(([key, change]) => (
                        <FieldDiff
                          key={key}
                          fieldName={key}
                          before={change.before}
                          after={change.after}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {log.changes &&
                  Object.keys(log.changes).length > 0 &&
                  !expandedLogs.has(log.id) && (
                    <div className="mt-2 text-sm text-muted-foreground">
                      {Object.keys(log.changes).length} field
                      {Object.keys(log.changes).length > 1 ? 's' : ''} changed
                    </div>
                  )}

                <div className="mt-3 text-xs text-muted-foreground">
                  {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AuditTrail;
