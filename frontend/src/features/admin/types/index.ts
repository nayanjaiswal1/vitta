import { SubscriptionTier } from '@/config/subscription-config';

export interface User {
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
