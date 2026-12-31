import api from '@/services/api';
import { Job, JobLog, JobStatistics, QueueStatus, JobQuery, QueueAction } from '../types';

export const jobsApi = {
  // Get jobs with filtering and pagination
  getJobs: async (query: JobQuery) => {
    const response: any = await api.get('/job-monitor/jobs', { params: query });
    return response;
  },

  // Get job by ID
  getJobById: async (id: string): Promise<Job> => {
    const response: any = await api.get(`/job-monitor/jobs/${id}`);
    return response;
  },

  // Get job logs
  getJobLogs: async (id: string): Promise<JobLog[]> => {
    const response: any = await api.get(`/job-monitor/jobs/${id}/logs`);
    return response;
  },

  // Get job statistics
  getStatistics: async (): Promise<JobStatistics> => {
    const response: any = await api.get('/job-monitor/statistics');
    return response;
  },

  // Retry a failed job
  retryJob: async (id: string, resetAttempts: boolean = true) => {
    const response: any = await api.post(`/job-monitor/jobs/${id}/retry`, {
      resetAttempts,
    });
    return response;
  },

  // Cancel a job
  cancelJob: async (id: string) => {
    const response: any = await api.delete(`/job-monitor/jobs/${id}`);
    return response;
  },

  // Get queue status
  getQueueStatus: async (queueName: string): Promise<QueueStatus> => {
    const response: any = await api.get(`/job-monitor/queues/${queueName}/status`);
    return response;
  },

  // Control queue
  controlQueue: async (queueName: string, action: QueueAction, grace?: number) => {
    const response: any = await api.post(`/job-monitor/queues/${queueName}/control`, {
      action,
      grace,
    });
    return response;
  },

  // Clean old jobs
  cleanJobs: async (olderThanDays: number = 30, status?: string) => {
    const response: any = await api.post('/job-monitor/jobs/clean', {
      olderThanDays,
      status,
    });
    return response;
  },

  // Check for stuck jobs
  checkStuckJobs: async () => {
    const response: any = await api.post('/job-monitor/jobs/check-stuck');
    return response;
  },

  // Get available queues
  getQueues: async () => {
    const response: any = await api.get('/job-monitor/queues');
    return response;
  },
};
