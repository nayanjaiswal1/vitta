import { SubscriptionTier } from '@/config/subscription-config';

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  subscriptionTier: SubscriptionTier;
  createdAt: string;
  subscription?: {
    id: string;
    status: string;
    startDate: string;
    endDate: string | null;
    billingCycle: string;
  };
}

export interface SystemSettings {
  enableNewUserRegistrations: boolean;
  allowFreeTrial: boolean;
  enableEmailNotifications: boolean;
  maintenanceMode: boolean;
  freeTrialDays: number;
  maxAccountsFree: number;
  maxTransactionsFree: number;
}

// Job monitoring types
export enum JobStatus {
  WAITING = 'waiting',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  FAILED = 'failed',
  DELAYED = 'delayed',
  PAUSED = 'paused',
  STUCK = 'stuck',
}

export enum JobPriority {
  LOW = 1,
  NORMAL = 2,
  HIGH = 3,
  CRITICAL = 4,
}

export enum JobType {
  EMAIL_SYNC = 'email_sync',
  TRANSACTION_IMPORT = 'transaction_import',
  REPORT_GENERATION = 'report_generation',
  INSIGHTS_GENERATION = 'insights_generation',
  BUDGET_REFRESH = 'budget_refresh',
  NOTIFICATION_DIGEST = 'notification_digest',
  CACHE_CLEANUP = 'cache_cleanup',
  BACKUP_VERIFICATION = 'backup_verification',
  ACCOUNT_RECONCILIATION = 'account_reconciliation',
  DATA_EXPORT = 'data_export',
}

export enum JobLogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
}

export enum QueueAction {
  PAUSE = 'pause',
  RESUME = 'resume',
  CLEAN = 'clean',
  DRAIN = 'drain',
}

export interface JobProgress {
  percentage: number;
  currentStep: string;
  totalSteps: number;
  completedSteps: number;
  estimatedTimeRemaining?: number;
  message?: string;
}

export interface JobResult {
  success: boolean;
  data?: any;
  error?: string;
  metadata?: Record<string, any>;
}

export interface Job {
  id: string;
  bullJobId: string;
  queueName: string;
  type: JobType;
  status: JobStatus;
  priority: JobPriority;
  data: Record<string, any>;
  progress: JobProgress | null;
  result: JobResult | null;
  error: string | null;
  stackTrace: string | null;
  attempts: number;
  maxAttempts: number;
  userId: string | null;
  startedAt: string | null;
  completedAt: string | null;
  failedAt: string | null;
  processedBy: string | null;
  duration: number;
  timeout: number | null;
  isDuplicate: boolean;
  deduplicationKey: string | null;
  rateLimitKey: string | null;
  metadata: Record<string, any> | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobLog {
  id: string;
  jobId: string;
  level: JobLogLevel;
  message: string;
  timestamp: string;
  metadata?: Record<string, any>;
  createdAt?: string;
  context?: Record<string, any>;
}

export interface JobStatistics {
  total: number;
  byStatus: Record<JobStatus, number>;
  byType: Record<JobType, number>;
  successRate: number;
  avgDuration: number;
  activeJobs: number;
}

export interface QueueStatus {
  name: string;
  isPaused: boolean;
  jobCounts: {
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  };
  counts?: {
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  };
  workers: number;
}

export interface JobQuery {
  status?: JobStatus;
  type?: JobType;
  search?: string;
  page?: number;
  limit?: number;
}
