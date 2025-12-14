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
  manual: 'Manual',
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
