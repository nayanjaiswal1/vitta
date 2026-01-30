import { useState } from 'react';
import { Job } from '../types';
import { useRetryJob, useCancelJob, useCleanJobs, useCheckStuckJobs } from '../hooks/useJobs';
import JobStatistics from '../components/JobStatistics';
import JobList from '../components/JobList';
import JobDetails from '../components/JobDetails';
import QueueControls from '../components/QueueControls';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, Trash2, RefreshCw, Activity, ListChecks, Settings2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { PageHeader } from '@/components/ui/PageHeader';

export default function JobsPageRedesigned() {
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showRetryDialog, setShowRetryDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showCleanDialog, setShowCleanDialog] = useState(false);

  const { mutate: retryJob, isPending: isRetrying } = useRetryJob();
  const { mutate: cancelJob, isPending: isCanceling } = useCancelJob();
  const { mutate: cleanJobs, isPending: isCleaning } = useCleanJobs();
  const { mutate: checkStuckJobs, isPending: isCheckingStuck } = useCheckStuckJobs();

  const handleViewDetails = (job: Job) => {
    setSelectedJob(job);
    setShowDetails(true);
  };

  const handleRetryJob = (job: Job) => {
    setSelectedJob(job);
    setShowRetryDialog(true);
  };

  const handleCancelJob = (job: Job) => {
    setSelectedJob(job);
    setShowCancelDialog(true);
  };

  const confirmRetry = () => {
    if (selectedJob) {
      retryJob({ id: selectedJob.id, resetAttempts: true });
    }
    setShowRetryDialog(false);
    setSelectedJob(null);
  };

  const confirmCancel = () => {
    if (selectedJob) {
      cancelJob(selectedJob.id);
    }
    setShowCancelDialog(false);
    setSelectedJob(null);
  };

  const handleCleanOldJobs = () => {
    setShowCleanDialog(true);
  };

  const confirmClean = () => {
    cleanJobs({ olderThanDays: 30 });
    setShowCleanDialog(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        breadcrumbs={[
          { label: 'Admin', href: '/admin/super' },
          { label: 'Job Monitor' },
        ]}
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
      <Tabs defaultValue="overview" className="space-y-6">
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/30">
            <TabsList className="inline-flex p-1 bg-muted rounded-lg">
              <TabsTrigger
                value="overview"
                className="px-4 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              >
                <Activity className="h-4 w-4 mr-2" />
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="jobs"
                className="px-4 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              >
                <ListChecks className="h-4 w-4 mr-2" />
                Jobs
              </TabsTrigger>
              <TabsTrigger
                value="queues"
                className="px-4 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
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

      {/* Retry Job Confirmation */}
      <AlertDialog open={showRetryDialog} onOpenChange={setShowRetryDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retry Job</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to retry this job? This will reset the attempt count and
              requeue the job for processing.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRetrying}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRetry} disabled={isRetrying}>
              {isRetrying ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Retrying...
                </>
              ) : (
                'Retry'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel Job Confirmation */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Job</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this job? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCanceling}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancel} disabled={isCanceling}>
              {isCanceling ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Canceling...
                </>
              ) : (
                'Cancel Job'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clean Old Jobs Confirmation */}
      <AlertDialog open={showCleanDialog} onOpenChange={setShowCleanDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clean Old Jobs</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all jobs older than 30 days from the database. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCleaning}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmClean} disabled={isCleaning}>
              {isCleaning ? (
                <>
                  <Trash2 className="h-4 w-4 mr-2 animate-spin" />
                  Cleaning...
                </>
              ) : (
                'Clean Jobs'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
