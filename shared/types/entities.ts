/**
 * Shared entity type definitions
 * Single source of truth for domain models across the application
 */

// ==================== Transaction Types ====================

export interface Transaction {
  id: string;
  version?: number;
  date: string;
  /** "HH:MM:SS" when the source printed a time of day. */
  time?: string | null;
  /** The title shown everywhere. */
  name: string;
  /** The bank's own text (stored in `metadata.statementText`). */
  description: string;
  amount: number;
  currency?: string;
  type: 'income' | 'expense' | 'transfer' | 'settlement' | 'lend' | 'borrow' | 'group';
  direction?: TransactionDirection;
  scope?: TransactionScope;
  status?: TransactionStatus;
  reviewRequired?: boolean;
  reviewNotes?: string | null;
  ownerUserId?: string;
  merchantName?: string | null;
  paidBy?: TransactionPaidBy | null;
  categoryId: string;
  accountId: string;
  /** Transfers only: the account the money went to (`accountId` is where it left). */
  transferToAccountId?: string | null;
  /** On a purchase: cashback/refunds linked to it; its net price is amount - refundedAmount. */
  refundedAmount?: number;
  /** On a refund/cashback: the purchase it came back from. */
  refundOf?: { id: string; description: string } | null;
  notes?: string;
  isVerified?: boolean;
  isMerged?: boolean;
  mergedIntoId?: string;
  mergedAt?: string;
  mergedTransactions?: Transaction[];
  hasHistory?: boolean;
  attachments?: TransactionAttachment[];
  sourceType?: 'manual' | 'investment' | 'shared_expense' | 'recurring';
  sourceId?: string | null;
  source?: 'manual' | 'email' | 'file_import' | 'api' | 'chat';
  metadata?: Record<string, unknown>;
  documentSummary?: TransactionDocumentSummary | null;
  collaboration?: TransactionCollaboration | null;
  activity?: TransactionActivityEntry[];
  attachmentCount?: number;
  tags?: Tag[];
  category?: Category;
  account?: Account;
  lineItems?: TransactionLineItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TransactionPaidByParticipant {
  memberId: string;
  name: string;
  userId?: string | null;
  shareAmount: number;
}

export type TransactionPaidBy =
  | { kind: 'account'; id: string; name: string; iconKey?: string | null }
  | {
      kind: 'participant';
      id: string;
      name: string;
      userId?: string | null;
      participants: TransactionPaidByParticipant[];
    };

export interface TransactionLineItem {
  id: string;
  transactionId: string;
  categoryId: string;
  description: string;
  amount: number;
  sortOrder: number;
  category?: Category;
}

export type TransactionType = 'income' | 'expense' | 'transfer' | 'settlement';
export type TransactionSource = 'manual' | 'email' | 'file_import' | 'api' | 'chat';
export type TransactionSourceType = 'manual' | 'investment' | 'shared_expense' | 'recurring';
export type TransactionDirection = 'income' | 'expense' | 'transfer';
export type TransactionScope = 'personal' | 'shared' | 'group' | 'family' | 'lend' | 'borrow';
export type TransactionStatus = 'draft' | 'pending_review' | 'confirmed' | 'settled' | 'cancelled';
export type ParticipantKind = 'user' | 'contact' | 'ad_hoc';
export type SplitMethod = 'equal' | 'exact' | 'percentage' | 'shares';

export interface TransactionAttachment {
  id: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  storageKey: string;
  url?: string;
  documentId?: string | null;
  documentType?: 'invoice' | 'receipt' | 'statement' | 'other';
}

export interface TransactionDocumentSummary {
  merchantName?: string | null;
  invoiceNumber?: string | null;
  documentDate?: string | null;
  subtotal?: number | null;
  tax?: number | null;
  tip?: number | null;
  discount?: number | null;
  total?: number | null;
  currency?: string | null;
  lineItems?: string[];
  provider?: string | null;
  confidence?: number | string | null;
  requestId?: string | null;
  responseId?: string | null;
}

export interface TransactionParticipant {
  id: string;
  kind: ParticipantKind;
  userId?: string | null;
  contactId?: string | null;
  displayName: string;
  isOwner?: boolean;
  isPayer?: boolean;
  shareValue?: number;
  paidAmount?: number;
  owedAmount?: number;
  netBalance?: number;
  protectedFields?: string[];
}

export interface TransactionSettlementRecord {
  id: string;
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;
  currency?: string | null;
  note?: string | null;
  recordedByUserId?: string | null;
  recordedAt: string;
}

export interface TransactionBalanceParticipantSummary {
  participantId: string;
  displayName: string;
  paidAmount: number;
  owedAmount: number;
  netBalance: number;
  outstandingBalance: number;
  payable: number;
  receivable: number;
}

export interface TransactionBalanceSummary {
  participants: TransactionBalanceParticipantSummary[];
  totalOutstanding: number;
  totalReceivable: number;
  totalPayable: number;
  settlementCount: number;
  isSettled: boolean;
}

export interface TransactionSettlementSuggestion {
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;
  currency?: string | null;
}

// ==================== Document Processing ====================

export type DocumentProcessingProvider = 'openai' | 'gemini' | 'ocr_space';

export type DocumentProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type DocumentReviewStatus = 'pending' | 'resolved';

export interface DocumentProcessingRequest {
  id: string;
  userId: string;
  fileName: string;
  originalFileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  provider: DocumentProcessingProvider;
  status: DocumentProcessingStatus;
  subscriptionTier?: string;
  accountId?: string;
  fileHash?: string;
  requestPayload?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export interface DocumentProcessingResponse {
  id: string;
  requestId: string;
  provider: DocumentProcessingProvider;
  responsePayload: Record<string, unknown>;
  extractedData: Record<string, unknown>;
  documentSummary?: Record<string, unknown> | null;
  fieldProvenance?: Record<string, unknown> | null;
  userEditedData?: Record<string, unknown> | null;
  wasEdited?: boolean;
  editedFields?: string[] | null;
  editedAt?: string | null;
  editedByUserId?: string | null;
  confidence?: number;
  processingTimeMs?: number;
  tokensUsed?: number;
  cost?: number;
  errorMessage?: string | null;
  reviewRequired?: boolean;
  completedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DocumentProcessingReview {
  id: string;
  requestId: string;
  responseId: string;
  userId: string;
  status: DocumentReviewStatus;
  reason: string;
  priority?: string | null;
  resolutionNotes?: string | null;
  resolvedByUserId?: string | null;
  resolvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface TransactionCollaboration {
  contextType?: 'shared' | 'group' | 'family' | 'lend' | 'borrow';
  contextId?: string | null;
  payerParticipantId?: string | null;
  splitMethod?: SplitMethod;
  participants?: TransactionParticipant[];
  totals?: {
    paid?: number;
    owed?: number;
    outstanding?: number;
  };
  balanceSummary?: TransactionBalanceSummary;
  settlementRecords?: TransactionSettlementRecord[];
  settlementSuggestions?: TransactionSettlementSuggestion[];
}

export interface TransactionActivityEntry {
  id: string;
  action: string;
  actorUserId?: string;
  description?: string;
  createdAt: string;
  changes?: {
    oldValues?: Record<string, unknown> | null;
    newValues?: Record<string, unknown> | null;
  };
}

export interface ChatTransactionCard {
  kind: 'transaction_card';
  transactionId: string;
  title: string;
  subtitle?: string;
  amount: number;
  currency: string;
  status?: TransactionStatus;
  scope?: TransactionScope;
  participantsSummary?: string;
  deepLink?: string;
}

// ==================== Category Types ====================

export interface Category {
  id: string;
  name: string;
  /** URL name for filters, fixed at creation (survives renames); null when the name has no a-z/0-9. */
  slug?: string | null;
  icon?: string | null;
  color?: string | null;
  type?: 'income' | 'expense' | 'both';
  description?: string;
  parentId?: string | null;
  parent?: Category;
  children?: Category[];
  isDefault?: boolean;
  isActive?: boolean;
  isArchived?: boolean;
  isReadOnly?: boolean;
  usageCount?: number;
  userId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type CategoryType = 'income' | 'expense' | 'both';

// ==================== Account Types ====================

export interface Account {
  id: string;
  name: string;
  /** URL name for filters, fixed at creation (survives renames); null when the name has no a-z/0-9. */
  slug?: string | null;
  type: AccountType;
  icon?: string | null;
  color?: string | null;
  balance: number;
  currency?: string;
  isActive?: boolean;
  isPrimary?: boolean;
  description?: string;
  institutionName?: string;
  bankName?: string;
  reconciliationStatus?: string;
  accountNumber?: string;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

export type AccountType =
  | 'bank'
  | 'wallet'
  | 'cash'
  | 'card'
  | 'investment'
  | 'loan'
  | 'other'
  | 'checking'
  | 'savings'
  | 'credit_card';

// ==================== Budget Types ====================

export interface Budget {
  id: string;
  name: string;
  amount: number;
  spent?: number;
  type: 'category' | 'total' | 'account';
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  categoryId?: string | null;
  accountId?: string | null;
  alertThreshold?: number;
  alertEnabled?: boolean;
  isActive?: boolean;
  userId: string;
  category?: Category;
  account?: Account;
  createdAt?: string;
  updatedAt?: string;
}

export type BudgetPeriod = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';

// ==================== Tag Types ====================

export interface Tag {
  id: string;
  name: string;
  color?: string | null;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== Group Types ====================

export interface Group {
  id: string;
  name: string;
  description?: string;
  icon?: string | null;
  color?: string | null;
  currency?: string;
  isActive?: boolean;
  createdBy: string;
  members?: GroupMember[];
  createdAt?: string;
  updatedAt?: string;
  /** Splitwise group id when pulled in via Splitwise sync; read-only in the FMS UI when set. */
  splitwiseId?: string | null;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  role: GroupMemberRole;
  isActive?: boolean;
  user?: User;
  group?: Group;
  joinedAt?: string;
}

export type GroupMemberRole = 'owner' | 'admin' | 'member';

export interface GroupTransaction {
  id: string;
  groupId: string;
  description: string;
  amount: number;
  paidBy: string;
  splitType: 'equal' | 'percentage' | 'exact';
  date: string;
  categoryId?: string;
  notes?: string;
  splits?: GroupTransactionSplit[];
  group?: Group;
  category?: Category;
  payer?: User;
  createdAt?: string;
  updatedAt?: string;
}

export interface GroupTransactionSplit {
  id: string;
  groupTransactionId: string;
  userId: string;
  amount: number;
  percentage?: number;
  isPaid?: boolean;
  paidAt?: string;
  user?: User;
}

// ==================== Lend/Borrow Types ====================

export interface LendBorrow {
  id: string;
  type: 'lend' | 'borrow';
  contactId: string;
  amount: number;
  currency?: string;
  description: string;
  date: string;
  dueDate?: string | null;
  status: LendBorrowStatus;
  reminderEnabled?: boolean;
  notes?: string;
  userId: string;
  contact?: Contact;
  transactions?: LendBorrowTransaction[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LendBorrowTransaction {
  id: string;
  lendBorrowId: string;
  amount: number;
  type: 'payment' | 'adjustment';
  date: string;
  notes?: string;
  createdAt?: string;
}

export type LendBorrowType = 'lend' | 'borrow';
export type LendBorrowStatus = 'active' | 'partially_settled' | 'settled' | 'cancelled';

export interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== User Types ====================

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string | null;
  currency?: string;
  timezone?: string;
  language?: string;
  isActive?: boolean;
  isDemo?: boolean;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== Notification Types ====================

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string | null;
  data?: Record<string, unknown>;
  createdAt?: string;
}

export type NotificationType =
  | 'budget_alert'
  | 'bill_reminder'
  | 'group_invite'
  | 'payment_received'
  | 'system';

// ==================== Investment Types ====================

export interface Investment {
  id: string;
  name: string;
  accountId: string;
  instrument: InvestmentType;
  symbol?: string | null;
  investedAmount: number;
  currentValue: number;
  /** Numeric column, sent as text. */
  quantity: string;
  currency?: string;
  purchaseDate: string;
  maturityDate?: string;
  broker?: string;
  notes?: string | null;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

export type InvestmentType =
  | 'stock'
  | 'etf'
  | 'mutual_fund'
  | 'bond'
  | 'crypto'
  | 'fixed_deposit'
  | 'real_estate'
  | 'precious_metal'
  | 'other';

// ==================== Balance Snapshot Types ====================

export interface AccountBalanceSnapshot {
  id: string;
  userId: string;
  accountId: string;
  snapshotDate: string;
  balance: number;
  isManualEntry: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BalanceMatrixResponse {
  accounts: Array<{
    id: string;
    name: string;
    type: string;
    icon?: string | null;
    color?: string | null;
    currency: string;
  }>;
  dates: string[];
  snapshots: Record<string, Record<string, AccountBalanceSnapshot>>;
}

export interface UpsertSnapshotResponse {
  snapshot: AccountBalanceSnapshot;
  previousBalance: number | null;
  difference: number | null;
}

// ==================== Utility Types ====================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

// ==================== Household Types ====================

export interface Household {
  id: string;
  name: string;
  description?: string;
  currency: string;
  timezone: string;
  maxMembers: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HouseholdMember {
  id: string;
  householdId: string;
  userId: string;
  role: HouseholdRole;
  status: MembershipStatus;
  joinedAt: string;
  user?: User;
}

export type HouseholdRole = 'owner' | 'co_admin' | 'adult_member' | 'teen' | 'child' | 'guest';
export type MembershipStatus = 'active' | 'suspended' | 'invited';

// ==================== Spending Limit Types ====================

export interface SpendingLimit {
  id: string;
  householdId: string;
  memberId?: string;
  categoryId?: string;
  accountId?: string;
  amount: number;
  period: SpendingLimitPeriod;
  enforcementMode: EnforcementMode;
  alertThresholds: number[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SpendingLimitPeriod = 'daily' | 'weekly' | 'monthly' | 'custom';
export type EnforcementMode = 'hard' | 'soft' | 'alert_only';

// ==================== Allowance Types ====================

export interface Allowance {
  id: string;
  householdId: string;
  memberId: string;
  amount: number;
  frequency: AllowanceFrequency;
  nextPaymentDate: string;
  payoutAccountId?: string;
  autoCreateTransaction: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AllowanceFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';

// ==================== Form Types ====================

export interface FormField<T = any> {
  name: keyof T;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required?: boolean;
  validation?: Record<string, unknown>;
  options?: Array<{ label: string; value: string | number }>;
  defaultValue?: T;
  disabled?: boolean;
  helperText?: string;
}

export type FormFieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'password'
  | 'date'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'textarea'
  | 'currency'
  | 'file';
