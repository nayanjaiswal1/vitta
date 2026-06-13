import { Users, DollarSign, Flag, Settings, Shield, Crown, Sparkles } from 'lucide-react';
import { SubscriptionTier } from '@/types/settings.types';
import type { AdminUser as User } from '@/types/auth.types';

export const TIER_CONFIG = {
  [SubscriptionTier.FREE]: {
    color: 'bg-muted/10 text-muted-foreground border-border',
    icon: Users,
  },
  [SubscriptionTier.BASIC]: {
    color: 'bg-primary/10 text-primary border-primary/20',
    icon: Shield,
  },
  [SubscriptionTier.PREMIUM]: {
    color: 'bg-accent/10 text-accent border-accent/30',
    icon: Sparkles,
  },
  [SubscriptionTier.ENTERPRISE]: {
    color: 'bg-warning/10 text-warning border-warning/30',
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
