import { Users, DollarSign, Flag, Settings, Shield, Crown, Sparkles } from 'lucide-react';
import { SubscriptionTier } from '@/config/subscription-config';
import { AdminUser as User } from '../types';

export const TIER_CONFIG = {
  [SubscriptionTier.FREE]: { color: 'bg-gray-100 text-gray-600 border-gray-200', icon: Users },
  [SubscriptionTier.BASIC]: { color: 'bg-blue-50 text-blue-600 border-blue-200', icon: Shield },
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

export const STATS = [
  { icon: Users, color: 'blue', label: 'Total Users', getValue: (users: User[]) => users.length },
  {
    icon: DollarSign,
    color: 'green',
    label: 'Paid Users',
    getValue: (users: User[]) =>
      users.filter((u) => u.subscriptionTier !== SubscriptionTier.FREE).length,
  },
  {
    icon: Flag,
    color: 'purple',
    label: 'Features',
    getValue: () => Object.keys(Flag).length,
  },
  { icon: Settings, color: 'amber', label: 'Tiers', getValue: () => 4 },
];
