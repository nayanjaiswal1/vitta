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
} from 'lucide-react';

export const categoryIconMap: Record<string, any> = {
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
  investment: 'bg-purple-100 text-purple-700 border-purple-200',
  shared_expense: 'bg-primary/10100 text-primary700 border-primary/20200',
  recurring: 'bg-amber-100 text-amber-700 border-amber-200',
  lend_borrow: 'bg-success/10 text-success border-green-200',
  group: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  manual: 'bg-muted/10 text-muted border-gray-200',
};

/**
 * Get category icon component
 */
export function getCategoryIcon(iconName: string | null) {
  if (!iconName) return null;
  return categoryIconMap[iconName.toLowerCase()] || null;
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
