/**
 * Transaction icon mappings
 * Centralized icon configuration for categories, accounts, and sources
 */

import {
  ShoppingCart,
  Home,
  Car,
  Utensils,
  Coffee,
  Smartphone,
  Heart,
  Briefcase,
  Gift,
  Zap,
  DollarSign,
  CreditCard,
  Wallet,
  Building2,
  TrendingUp,
  Users,
  Repeat,
  Mail,
  FileText,
  MessageSquare,
  Database,
  ShoppingBasket,
  Plane,
  Clapperboard,
  Fuel,
  Pill,
  GraduationCap,
  Repeat as SubscriptionIcon,
  KeyRound,
  Shield,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import type { AiIconKey } from '@shared/constants/ai-icons';

/** An icon for every AI icon key (`aiIconKey`); typed against the shared list. */
export const categoryIconMap: Record<AiIconKey, LucideIcon> = {
  shopping: ShoppingCart,
  home: Home,
  transport: Car,
  food: Utensils,
  coffee: Coffee,
  phone: Smartphone,
  health: Heart,
  work: Briefcase,
  gift: Gift,
  utilities: Zap,
  salary: DollarSign,
  groceries: ShoppingBasket,
  travel: Plane,
  entertainment: Clapperboard,
  fuel: Fuel,
  pharmacy: Pill,
  education: GraduationCap,
  subscription: SubscriptionIcon,
  rent: KeyRound,
  insurance: Shield,
  misc: Tag,
};

export const accountIconMap: Record<string, any> = {
  bank: Building2,
  card: CreditCard,
  wallet: Wallet,
  cash: DollarSign,
  default: Wallet,
};

export const sourceTypeIconMap: Record<string, any> = {
  investment: TrendingUp,
  shared_expense: Users,
  recurring: Repeat,
  lend_borrow: DollarSign,
  group: Users,
};

export const sourceIconMap: Record<string, any> = {
  email: Mail,
  file_import: FileText,
  chat: MessageSquare,
  api: Database,
};

export const sourceLabels: Record<string, string> = {
  email: 'From Email',
  file_import: 'Imported',
  chat: 'From Chat',
  api: 'From API',
};

export const sourceTypeLabels: Record<string, string> = {
  investment: 'Investment',
  shared_expense: 'Shared Expense',
  recurring: 'Recurring',
  lend_borrow: 'Lend/Borrow',
  group: 'Group',
  manual: 'Manual',
};

export const sourceTypeColors: Record<string, string> = {
  investment: 'bg-accent/10 text-accent border-accent/30',
  shared_expense: 'bg-primary/10 text-primary border-primary/20',
  recurring: 'bg-warning/10 text-warning border-warning/30',
  lend_borrow: 'bg-success/10 text-success border-success/30',
  group: 'bg-primary/10 text-primary border-primary/30',
  manual: 'bg-muted/10 text-muted-foreground border-border',
};

/**
 * Get category icon component
 */
export function getCategoryIcon(iconName: string | null) {
  if (!iconName) return null;
  return (
    (categoryIconMap as Record<string, LucideIcon | undefined>)[iconName.toLowerCase()] ?? null
  );
}

/**
 * Get account icon component
 */
export function getAccountIcon(account: { icon?: string | null; type?: string }) {
  if (account.icon) {
    return accountIconMap[account.icon.toLowerCase()] || accountIconMap.default;
  }
  return accountIconMap[account.type?.toLowerCase() || 'default'] || accountIconMap.default;
}
