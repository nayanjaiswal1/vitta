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
} from 'lucide-react';

// Keep in sync with backend AI_ICON_KEYS (backend/src/modules/ai/dto/ai.dto.ts)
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

/**
 * Icon for a transaction: prefers the AI-picked icon key, falls back to the category's icon.
 */
export function getTransactionIcon(transaction: {
  aiIconKey?: string | null;
  category?: { icon?: string | null } | null;
}) {
  if (transaction.aiIconKey) {
    const icon = categoryIconMap[transaction.aiIconKey.toLowerCase()];
    if (icon) return icon;
  }
  if (transaction.category?.icon) {
    const icon = categoryIconMap[transaction.category.icon.toLowerCase()];
    if (icon) return icon;
  }
  return Tag;
}
