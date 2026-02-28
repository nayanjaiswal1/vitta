import { useState } from 'react';
import { useJobs } from '../hooks/useJobs';
import { Job, JobStatus, JobType } from '../types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Eye,
  RefreshCw,
  Loader2,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  ListChecks,
} from 'lucide-react';
import { format } from 'date-fns';

interface JobListProps {
  onViewDetails: (job: Job) => void;
  onRetryJob: (job: Job) => void;
  onCancelJob: (job: Job) => void;
}

export default function JobListImproved({ onViewDetails, onRetryJob, onCancelJob }: JobListProps) {
  const [statusFilter, setStatusFilter] = useState<JobStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<JobType | 'all'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading, refetch, isFetching } = useJobs({
    status: statusFilter === 'all' ? undefined : statusFilter,
    type: typeFilter === 'all' ? undefined : typeFilter,
    page,
    limit,
  });

  const getStatusColor = (status: JobStatus) => {
    switch (status) {
      case JobStatus.COMPLETED:
        return 'bg-success hover:bg-success/90 text-success-foreground';
      case JobStatus.FAILED:
        return 'bg-destructive hover:bg-destructive/90 text-destructive-foreground';
      case JobStatus.ACTIVE:
        return 'bg-info hover:bg-info/90 text-info-foreground';
      case JobStatus.STUCK:
        return 'bg-warning hover:bg-warning/90 text-warning-foreground';
      case JobStatus.WAITING:
        return 'bg-warning hover:bg-warning/90 text-warning-foreground';
      case JobStatus.DELAYED:
        return 'bg-primary hover:bg-primary/90 text-primary-foreground';
      case JobStatus.PAUSED:
        return 'bg-muted hover:bg-muted/80 text-muted-foreground';
      default:
        return 'bg-muted hover:bg-muted/80 text-muted-foreground';
    }
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const formatJobType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const filteredJobs = data?.jobs.filter((job) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      job.id.toLowerCase().includes(searchLower) ||
      job.type.toLowerCase().includes(searchLower) ||
      job.bullJobId.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[250px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by ID, type, or Bull Job ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as JobStatus | 'all');
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value={JobStatus.ACTIVE}>Active</SelectItem>
            <SelectItem value={JobStatus.WAITING}>Waiting</SelectItem>
            <SelectItem value={JobStatus.COMPLETED}>Completed</SelectItem>
            <SelectItem value={JobStatus.FAILED}>Failed</SelectItem>
            <SelectItem value={JobStatus.STUCK}>Stuck</SelectItem>
            <SelectItem value={JobStatus.DELAYED}>Delayed</SelectItem>
            <SelectItem value={JobStatus.PAUSED}>Paused</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={typeFilter}
          onValueChange={(value) => {
            setTypeFilter(value as JobType | 'all');
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.values(JobType).map((type) => (
              <SelectItem key={type} value={type}>
                {formatJobType(type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card shadow-card">
        {isLoading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredJobs && filteredJobs.length > 0 ? (
          <>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-semibold">Type</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Progress</TableHead>
                  <TableHead className="font-semibold">Attempts</TableHead>
                  <TableHead className="font-semibold">Duration</TableHead>
                  <TableHead className="font-semibold">Created</TableHead>
                  <TableHead className="font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredJobs.map((job: Job) => (
                  <TableRow key={job.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">{formatJobType(job.type)}</TableCell>
                    <TableCell>
                      <Badge className={`${getStatusColor(job.status)} text-white border-0`}>
                        {job.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {job.progress ? (
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${job.progress.percentage}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground min-w-[3ch]">
                            {job.progress.percentage}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`text-sm ${job.attempts >= job.maxAttempts ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}
                      >
                        {job.attempts}/{job.maxAttempts}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">
                        {job.duration > 0 ? formatDuration(job.duration) : '—'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {format(new Date(job.createdAt), 'MMM dd, HH:mm')}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewDetails(job)}
                          className="h-8 w-8 p-0"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {job.status === JobStatus.FAILED && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRetryJob(job)}
                            className="h-8 w-8 p-0"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                        )}
                        {(job.status === JobStatus.WAITING || job.status === JobStatus.ACTIVE) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onCancelJob(job)}
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-border">
                <div className="text-sm text-muted-foreground">
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, data.total)} of{' '}
                  {data.total} jobs
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, data.totalPages) }, (_, i) => {
                      let pageNum;
                      if (data.totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (page <= 3) {
                        pageNum = i + 1;
                      } else if (page >= data.totalPages - 2) {
                        pageNum = data.totalPages - 4 + i;
                      } else {
                        pageNum = page - 2 + i;
                      }

                      return (
                        <Button
                          key={pageNum}
                          variant={page === pageNum ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setPage(pageNum)}
                          className="h-8 w-8 p-0"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page + 1)}
                    disabled={page === data.totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-48 text-center p-6">
            <ListChecks className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">No jobs found</h3>
            <p className="text-sm text-muted-foreground mt-2">
              {search
                ? 'Try adjusting your search or filters'
                : 'No jobs match the selected filters'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
