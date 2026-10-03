import { useState } from 'react';
import { Job } from '../types';
import { useRetryJob, useCancelJob, useCleanJobs, useCheckStuckJobs } from '../hooks/useJobs';
import JobStatistics from '../components/JobStatistics';
import JobList from '../components/JobList';
import JobDetails from '../components/JobDetails';
import QueueControls from '../components/QueueControls';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/design-system';
import { AlertCircle, Trash2, Activity, ListChecks, Settings2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useConfirm } from '@/hooks/useConfirm';
import { PageHeader } from '@/components/ui/PageHeader';
import { useUrlTab } from '@hooks/useUrlTab';

const TABS = ['overview', 'jobs', 'queues'] as const;

export default function JobsPageRedesigned() {
  const [tab, setTab] = useUrlTab(TABS);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const { confirmState, confirm, closeConfirm } = useConfirm();

  const { mutate: retryJob, isPending: isRetrying } = useRetryJob();
  const { mutate: cancelJob, isPending: isCanceling } = useCancelJob();
  const { mutate: cleanJobs, isPending: isCleaning } = useCleanJobs();
  const { mutate: checkStuckJobs, isPending: isCheckingStuck } = useCheckStuckJobs();

  const handleViewDetails = (job: Job) => {
    setSelectedJob(job);
    setShowDetails(true);
  };

  const handleRetryJob = (job: Job) =>
    confirm({
      title: 'Retry Job',
      message: 'This will reset the attempt count and requeue the job for processing.',
      confirmLabel: 'Retry',
      variant: 'info',
      onConfirm: () => retryJob({ id: job.id, resetAttempts: true }),
    });

  const handleCancelJob = (job: Job) =>
    confirm({
      title: 'Cancel Job',
      message: 'Are you sure you want to cancel this job? This action cannot be undone.',
      confirmLabel: 'Cancel Job',
      variant: 'danger',
      onConfirm: () => cancelJob(job.id),
    });

  const handleCleanOldJobs = () =>
    confirm({
      title: 'Clean Old Jobs',
      message:
        'This will permanently delete all jobs older than 30 days from the database. This action cannot be undone.',
      confirmLabel: 'Clean Jobs',
      variant: 'danger',
      onConfirm: () => cleanJobs({ olderThanDays: 30 }),
    });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        buttons={[
          {
            label: 'Check Stuck',
            icon: AlertCircle,
            onClick: () => checkStuckJobs(),
            variant: 'outline' as const,
            disabled: isCheckingStuck,
          },
          {
            label: 'Clean Old Jobs',
            icon: Trash2,
            onClick: handleCleanOldJobs,
            variant: 'outline' as const,
            disabled: isCleaning,
          },
        ]}
      />

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/30">
            <TabsList className="inline-flex p-1 bg-muted rounded-lg">
              <TabsTrigger
                value="overview"
                className="px-4 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-card"
              >
                <Activity className="h-4 w-4 mr-2" />
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="jobs"
                className="px-4 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-card"
              >
                <ListChecks className="h-4 w-4 mr-2" />
                Jobs
              </TabsTrigger>
              <TabsTrigger
                value="queues"
                className="px-4 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-card"
              >
                <Settings2 className="h-4 w-4 mr-2" />
                Queues
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6">
            <TabsContent value="overview" className="m-0 space-y-6">
              <JobStatistics />
            </TabsContent>

            <TabsContent value="jobs" className="m-0">
              <JobList
                onViewDetails={handleViewDetails}
                onRetryJob={handleRetryJob}
                onCancelJob={handleCancelJob}
              />
            </TabsContent>

            <TabsContent value="queues" className="m-0">
              <QueueControls />
            </TabsContent>
          </div>
        </div>
      </Tabs>

      {/* Job Details Dialog */}
      <JobDetails job={selectedJob} open={showDetails} onClose={() => setShowDetails(false)} />

      <ConfirmDialog
        {...confirmState}
        onClose={closeConfirm}
        isLoading={isRetrying || isCanceling || isCleaning}
      />
    </div>
  );
}
