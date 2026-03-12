import { Users, DollarSign, Flag, Settings, Shield, Crown, Sparkles } from 'lucide-react';
import { SubscriptionTier } from '@/config/subscription-config';
import { AdminUser as User } from '../types';

export const TIER_CONFIG = {
  [SubscriptionTier.FREE]: { color: 'bg-muted/10 text-muted border-gray-200', icon: Users },
  [SubscriptionTier.BASIC]: {
    color: 'bg-primary/1050 text-primary600 border-primary/20200',
    icon: Shield,
  },
  [SubscriptionTier.PREMIUM]: {
    color: 'bg-purple-50 text-purple-600 border-purple-200',
    icon: Sparkles,
  },
  [SubscriptionTier.ENTERPRISE]: {
    color: 'bg-amber-50 text-amber-600 border-amber-200',
    icon: Crown,
  },
};

export const TABS = [
  { id: 'users' as const, label: 'Users', icon: Users },
  { id: 'subscriptions' as const, label: 'Subscriptions', icon: DollarSign },
  { id: 'features' as const, label: 'Features', icon: Flag },
  { id: 'settings' as const, label: 'Settings', icon: Settings },
];

export const STATS: Array<{
  icon: typeof Users;
  color: 'primary' | 'success' | 'warning' | 'destructive' | 'info';
  label: string;
  getValue: (users: User[]) => number;
}> = [
  { icon: Users, color: 'info', label: 'Total Users', getValue: (users: User[]) => users.length },
  {
    icon: DollarSign,
    color: 'success',
    label: 'Paid Users',
    getValue: (users: User[]) =>
      users.filter((u) => u.subscriptionTier !== SubscriptionTier.FREE).length,
  },
  {
    icon: Flag,
    color: 'primary',
    label: 'Features',
    getValue: () => Object.keys(Flag).length,
  },
  { icon: Settings, color: 'warning', label: 'Tiers', getValue: () => 4 },
];
