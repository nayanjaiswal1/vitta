import React, { useState } from 'react';
import { useAuditLogs, useAuditStatistics, useRefreshAuditLogs } from '../hooks/useAudit';
import { FieldDiff } from '@components/audit/FieldDiff';
import {
  Activity,
  Search,
  Download,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: Record<string, any>;
  newValues: Record<string, any>;
  changes: Record<string, { before: any; after: any }>;
  description?: string;
  createdAt: string;
}

type TabType = 'overview' | 'logs';

export const ActivityLogPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('logs');
  const [page, setPage] = useState(1);
  const limit = 50;

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAction, setSelectedAction] = useState<string>('');
  const [selectedEntityType, setSelectedEntityType] = useState<string>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());

  // React Query hooks
  const { data: statistics, isLoading: statsLoading } = useAuditStatistics();
  const {
    data: logsData,
    isLoading: logsLoading,
    error: logsError,
    refetch: refetchLogs,
  } = useAuditLogs({
    page,
    limit,
    search: searchQuery || undefined,
    action: selectedAction || undefined,
    entityType: selectedEntityType || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const { refresh } = useRefreshAuditLogs();

  const logs = logsData?.logs || [];
  const total = logsData?.total || 0;
  const totalPages = logsData?.totalPages || 1;

  const activeFiltersCount =
    (selectedAction ? 1 : 0) +
    (selectedEntityType ? 1 : 0) +
    (startDate ? 1 : 0) +
    (endDate ? 1 : 0);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedAction('');
    setSelectedEntityType('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const toggleExpanded = (logId: string) => {
    const newExpanded = new Set(expandedLogs);
    if (newExpanded.has(logId)) {
      newExpanded.delete(logId);
    } else {
      newExpanded.add(logId);
    }
    setExpandedLogs(newExpanded);
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Action', 'Entity Type', 'Description', 'Changes'];
    const rows = logs.map((log) => [
      new Date(log.createdAt).toISOString(),
      log.action,
      log.entityType,
      log.description || '',
      Object.keys(log.changes || {})
        .map((key) => `${key}: ${log.changes[key].before} → ${log.changes[key].after}`)
        .join('; '),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-log-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'create':
        return 'text-success bg-success/10';
      case 'update':
        return 'text-info bg-info/10';
      case 'delete':
        return 'text-error bg-error/10';
      default:
        return 'text-muted-foreground bg-muted';
    }
  };

  const renderLogItem = (log: AuditLog) => (
    <div key={log.id} className="bg-card border-b border-border p-4 hover:bg-muted/50">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-medium px-2 py-1 rounded ${getActionColor(log.action)}`}>
              {log.action.toUpperCase()}
            </span>
            <span className="text-sm font-medium text-foreground">{log.entityType}</span>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
            </span>
          </div>

          {log.description && <p className="text-sm text-foreground mt-1">{log.description}</p>}

          {log.changes && Object.keys(log.changes).length > 0 && (
            <div className="mt-2">
              {!expandedLogs.has(log.id) ? (
                <button
                  onClick={() => toggleExpanded(log.id)}
                  className="text-xs text-primary hover:text-primary-hover font-medium"
                >
                  Show {Object.keys(log.changes).length} change(s) ↓
                </button>
              ) : (
                <div>
                  <button
                    onClick={() => toggleExpanded(log.id)}
                    className="text-xs text-foreground hover:text-foreground/80 font-medium mb-2"
                  >
                    Hide changes ↑
                  </button>
                  <div className="bg-muted rounded p-3 space-y-1 text-sm">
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
            </div>
          )}

          <p className="text-xs text-muted-foreground mt-2">
            {new Date(log.createdAt).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );

  // Statistics Overview
  const renderOverview = () => {
    if (statsLoading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-muted border-t-foreground"></div>
        </div>
      );
    }

    if (!statistics) {
      return (
        <div className="text-center py-12 text-muted-foreground">
          <Activity className="w-12 h-12 mx-auto mb-3 text-muted" />
          <p>No statistics available</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-card p-4">
            <div className="text-sm text-muted-foreground">Total</div>
            <div className="text-2xl font-bold text-foreground">
              {statistics.total.toLocaleString()}
            </div>
          </div>
          <div className="bg-card border border-border rounded-card p-4">
            <div className="text-sm text-muted-foreground">Today</div>
            <div className="text-2xl font-bold text-foreground">
              {statistics.today.toLocaleString()}
            </div>
          </div>
          <div className="bg-card border border-border rounded-card p-4">
            <div className="text-sm text-muted-foreground">This Week</div>
            <div className="text-2xl font-bold text-foreground">
              {statistics.thisWeek.toLocaleString()}
            </div>
          </div>
          <div className="bg-card border border-border rounded-card p-4">
            <div className="text-sm text-muted-foreground">This Month</div>
            <div className="text-2xl font-bold text-foreground">
              {statistics.thisMonth.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Breakdown Tables */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-card border border-border rounded-card p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">By Action</h3>
            <div className="space-y-2">
              {statistics.byAction.map((item) => (
                <div key={item.action} className="flex justify-between text-sm">
                  <span className="text-foreground capitalize">{item.action}</span>
                  <span className="font-medium text-foreground">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-card border border-border rounded-card p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">By Entity Type</h3>
            <div className="space-y-2">
              {statistics.byEntity.map((item) => (
                <div key={item.entityType} className="flex justify-between text-sm">
                  <span className="text-foreground">{item.entityType}</span>
                  <span className="font-medium text-foreground">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col bg-white">
      {/* Header */}
      <div className="border-b border-border bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-foreground">Activity Log</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Track system activities and changes
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refresh()}
              className="px-3 py-2 text-sm text-foreground hover:bg-gray-100 rounded border border-border"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            {activeTab === 'logs' && (
              <button
                onClick={exportToCSV}
                disabled={logs.length === 0}
                className="px-3 py-2 text-sm text-foreground hover:bg-gray-100 rounded border border-border disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mt-4 border-b border-border">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-gray-900 text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'logs'
                ? 'border-gray-900 text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Activity Logs
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {activeTab === 'overview' ? (
          <div className="p-6">{renderOverview()}</div>
        ) : (
          <div className="flex flex-col h-full">
            {/* Search & Filter Bar */}
            <div className="border-b border-border bg-muted px-6 py-3">
              <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                  />
                </div>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-3 py-2 text-sm rounded border ${
                    activeFiltersCount > 0
                      ? 'bg-gray-900 text-white border-gray-900'
                      : 'bg-white text-foreground border-border hover:bg-muted'
                  }`}
                >
                  Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                </button>
              </div>

              {/* Filters */}
              {showFilters && (
                <div className="grid grid-cols-4 gap-3 mt-3 pt-3 border-t border-border">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Action</label>
                    <select
                      value={selectedAction}
                      onChange={(e) => {
                        setSelectedAction(e.target.value);
                        setPage(1);
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-border rounded focus:outline-none focus:ring-2 focus:ring-gray-900"
                    >
                      <option value="">All</option>
                      <option value="create">Create</option>
                      <option value="update">Update</option>
                      <option value="delete">Delete</option>
                      <option value="login">Login</option>
                      <option value="logout">Logout</option>
                      <option value="export">Export</option>
                      <option value="import">Import</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Entity Type
                    </label>
                    <select
                      value={selectedEntityType}
                      onChange={(e) => {
                        setSelectedEntityType(e.target.value);
                        setPage(1);
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-border rounded focus:outline-none focus:ring-2 focus:ring-gray-900"
                    >
                      <option value="">All</option>
                      <option value="Transaction">Transaction</option>
                      <option value="Account">Account</option>
                      <option value="Budget">Budget</option>
                      <option value="Category">Category</option>
                      <option value="Investment">Investment</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setPage(1);
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-border rounded focus:outline-none focus:ring-2 focus:ring-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setPage(1);
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-border rounded focus:outline-none focus:ring-2 focus:ring-gray-900"
                    />
                  </div>
                  <div className="col-span-4">
                    <button
                      onClick={clearFilters}
                      disabled={activeFiltersCount === 0}
                      className="text-xs text-blue-600 hover:text-blue-700 disabled:text-gray-400"
                    >
                      Clear all filters
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Results Info */}
            {!logsLoading && total > 0 && (
              <div className="px-6 py-2 bg-muted border-b border-border text-xs text-muted-foreground">
                Showing {logs.length} of {total.toLocaleString()} activities
              </div>
            )}

            {/* Activity List */}
            <div className="flex-1 overflow-auto">
              {logsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-border border-t-gray-900"></div>
                </div>
              ) : logsError ? (
                <div className="text-center py-12">
                  <AlertCircle className="w-12 h-12 mx-auto mb-3 text-red-500" />
                  <p className="text-sm text-foreground">Failed to load activity logs</p>
                  <button
                    onClick={() => refetchLogs()}
                    className="mt-3 text-sm text-blue-600 hover:text-blue-700"
                  >
                    Try again
                  </button>
                </div>
              ) : logs.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Activity className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">No activity found</p>
                  {activeFiltersCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="mt-2 text-sm text-blue-600 hover:text-blue-700"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="bg-white">{logs.map(renderLogItem)}</div>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="border-t border-border bg-white px-6 py-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="px-3 py-1 text-sm border border-border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage(page + 1)}
                      disabled={page === totalPages}
                      className="px-3 py-1 text-sm border border-border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityLogPage;
