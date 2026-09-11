export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

export enum SubscriptionTier {
  FREE = 'free',
  BASIC = 'basic',
  PREMIUM = 'premium',
  ENTERPRISE = 'enterprise',
}

export enum SubscriptionStatus {
  TRIALING = 'trialing',
  ACTIVE = 'active',
  PAST_DUE = 'past_due',
  CANCELED = 'canceled',
  EXPIRED = 'expired',
}

export enum BillingCycle {
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

export enum AccountType {
  BANK = 'bank',
  WALLET = 'wallet',
  CASH = 'cash',
  CARD = 'card',
  INVESTMENT = 'investment',
  LOAN = 'loan',
  OTHER = 'other',
}

export enum AccountReconciliationStatus {
  NONE = 'none',
  IN_PROGRESS = 'in_progress',
  RECONCILED = 'reconciled',
}

export enum CategoryKind {
  INCOME = 'income',
  EXPENSE = 'expense',
  BOTH = 'both',
}

export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense',
  TRANSFER = 'transfer',
}

export enum TransactionStatus {
  DRAFT = 'draft',
  PENDING_REVIEW = 'pending_review',
  CONFIRMED = 'confirmed',
  SETTLED = 'settled',
  CANCELLED = 'cancelled',
}

export enum TransactionSource {
  MANUAL = 'manual',
  IMPORT_FILE = 'import_file',
  IMPORT_EMAIL = 'import_email',
  IMPORT_DOCUMENT = 'import_document',
  API = 'api',
  CHAT = 'chat',
  RECURRING = 'recurring',
  LEDGER_SETTLEMENT = 'ledger_settlement',
}

export enum PaymentMode {
  CASH = 'cash',
  CARD = 'card',
  BANK_TRANSFER = 'bank_transfer',
  CHECK = 'check',
  DIGITAL_WALLET = 'digital_wallet',
  OTHER = 'other',
}

export enum RecurrencePeriod {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  BIWEEKLY = 'biweekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
  CUSTOM = 'custom',
}

export enum RecurrenceStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum BudgetScope {
  OVERALL = 'overall',
  CATEGORY = 'category',
  TAG = 'tag',
  ACCOUNT = 'account',
  GROUP = 'group',
}

export enum InvestmentInstrument {
  STOCK = 'stock',
  ETF = 'etf',
  MUTUAL_FUND = 'mutual_fund',
  BOND = 'bond',
  CRYPTO = 'crypto',
  FIXED_DEPOSIT = 'fixed_deposit',
  REAL_ESTATE = 'real_estate',
  PRECIOUS_METAL = 'precious_metal',
  OTHER = 'other',
}

export enum LedgerGroupType {
  ONE_TO_ONE = 'one_to_one',
  GROUP = 'group',
  TRIP = 'trip',
  HOUSEHOLD = 'household',
}

export enum LedgerMemberRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
}

export enum LedgerSplitType {
  EQUAL = 'equal',
  EXACT = 'exact',
  PERCENTAGE = 'percentage',
  SHARES = 'shares',
  FULL = 'full',
  ITEMIZED = 'itemized',
}

export enum LedgerEntryKind {
  EXPENSE = 'expense',
  SETTLEMENT = 'settlement',
  TRANSFER = 'transfer',
}

export enum HouseholdRole {
  OWNER = 'owner',
  CO_ADMIN = 'co_admin',
  ADULT_MEMBER = 'adult_member',
  TEEN = 'teen',
  CHILD = 'child',
  GUEST = 'guest',
}

export enum HouseholdMemberStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  PENDING = 'pending',
  REMOVED = 'removed',
}

export enum HouseholdInvitationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  EXPIRED = 'expired',
  REVOKED = 'revoked',
}

export enum SpendingLimitPeriod {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  CUSTOM = 'custom',
}

export enum SpendingLimitKind {
  HARD = 'hard',
  SOFT = 'soft',
  ALERT_ONLY = 'alert_only',
}

export enum AllowanceFrequency {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  BIWEEKLY = 'biweekly',
  MONTHLY = 'monthly',
}

export enum PrivacyRuleKind {
  HIDE_AMOUNT = 'hide_amount',
  HIDE_DESCRIPTION = 'hide_description',
  HIDE_CATEGORY = 'hide_category',
  HIDE_COMPLETELY = 'hide_completely',
}

export enum NotificationKind {
  // Core financial
  BUDGET_ALERT = 'budget_alert',
  SPENDING_LIMIT_WARNING = 'spending_limit_warning',
  SPENDING_LIMIT_EXCEEDED = 'spending_limit_exceeded',
  PAYMENT_REMINDER = 'payment_reminder',
  DUE_REPAYMENT = 'due_repayment',
  RECURRING_TRANSACTION_CREATED = 'recurring_transaction_created',
  // Group/ledger
  LEDGER_EXPENSE_ADDED = 'ledger_expense_added',
  LEDGER_SETTLEMENT_REQUESTED = 'ledger_settlement_requested',
  LEDGER_SETTLEMENT_COMPLETED = 'ledger_settlement_completed',
  // Household
  ALLOWANCE_CREATED = 'allowance_created',
  ALLOWANCE_UPDATED = 'allowance_updated',
  ALLOWANCE_PAID = 'allowance_paid',
  ALLOWANCE_PAYMENT_FAILED = 'allowance_payment_failed',
  HOUSEHOLD_ROLE_CHANGED = 'household_role_changed',
  HOUSEHOLD_INVITATION = 'household_invitation',
  REMOVED_FROM_HOUSEHOLD = 'removed_from_household',
  // Connections
  CONNECTION_REQUEST = 'connection_request',
  CONNECTION_ACCEPTED = 'connection_accepted',
  INVITATION_ACCEPTED = 'invitation_accepted',
  // AI / insights
  AI_INSIGHT = 'ai_insight',
  ANOMALY_DETECTED = 'anomaly_detected',
  // System
  IMPORT_COMPLETED = 'import_completed',
  EMAIL_SYNC_COMPLETED = 'email_sync_completed',
  SYSTEM = 'system',
  SUBSCRIPTION_RENEWED = 'subscription_renewed',
  SUBSCRIPTION_EXPIRING = 'subscription_expiring',
  ACCOUNT_SUSPENDED = 'account_suspended',
  ACCOUNT_RESTORED = 'account_restored',
}

export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  DISMISSED = 'dismissed',
}

export enum AuditEntityKind {
  USER = 'user',
  SESSION = 'session',
  ACCOUNT = 'account',
  TRANSACTION = 'transaction',
  CATEGORY = 'category',
  TAG = 'tag',
  BUDGET = 'budget',
  INVESTMENT_LOT = 'investment_lot',
  REMINDER = 'reminder',
  LEDGER_GROUP = 'ledger_group',
  LEDGER_ENTRY = 'ledger_entry',
  HOUSEHOLD = 'household',
  HOUSEHOLD_MEMBER = 'household_member',
  ALLOWANCE = 'allowance',
  SPENDING_LIMIT = 'spending_limit',
  PRIVACY_RULE = 'privacy_rule',
  SUBSCRIPTION = 'subscription',
  INVOICE = 'invoice',
  API_TOKEN = 'api_token',
  OAUTH_CONNECTION = 'oauth_connection',
  EMAIL_CONNECTION = 'email_connection',
  DOCUMENT_PROCESSING_REQUEST = 'document_processing_request',
  REPORT = 'report',
  RECONCILIATION = 'reconciliation',
  AI_CONFIG = 'ai_config',
  FEATURE_FLAG = 'feature_flag',
  USER_FEATURE_OVERRIDE = 'user_feature_override',
}

export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  RESTORE = 'restore',
  LOGIN = 'login',
  LOGOUT = 'logout',
  LOGIN_FAILED = 'login_failed',
  PASSWORD_CHANGED = 'password_changed',
  PASSWORD_RESET_REQUESTED = 'password_reset_requested',
  TWO_FACTOR_ENABLED = 'two_factor_enabled',
  TWO_FACTOR_DISABLED = 'two_factor_disabled',
  EXPORT = 'export',
  IMPORT = 'import',
  ROLE_CHANGED = 'role_changed',
  OWNERSHIP_TRANSFERRED = 'ownership_transferred',
  INVITATION_SENT = 'invitation_sent',
  INVITATION_ACCEPTED = 'invitation_accepted',
  INVITATION_REVOKED = 'invitation_revoked',
  MEMBER_REMOVED = 'member_removed',
  MEMBER_SUSPENDED = 'member_suspended',
  MEMBER_RESTORED = 'member_restored',
  SETTLED = 'settled',
  RECONCILED = 'reconciled',
  REVIEWED = 'reviewed',
  ENCRYPTION_KEY_ROTATED = 'encryption_key_rotated',
  MCP_TOOL_CALLED = 'mcp_tool_called',
}

export enum JobStatus {
  WAITING = 'waiting',
  ACTIVE = 'active',
  DELAYED = 'delayed',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  STUCK = 'stuck',
  CANCELLED = 'cancelled',
}

export enum JobPriority {
  LOW = 1,
  NORMAL = 2,
  HIGH = 3,
  CRITICAL = 4,
}

export enum JobKind {
  EMAIL_SYNC = 'email_sync',
  TRANSACTION_IMPORT = 'transaction_import',
  DOCUMENT_PROCESSING = 'document_processing',
  REPORT_GENERATION = 'report_generation',
  INSIGHTS_GENERATION = 'insights_generation',
  BUDGET_REFRESH = 'budget_refresh',
  NOTIFICATION_DIGEST = 'notification_digest',
  CACHE_CLEANUP = 'cache_cleanup',
  BACKUP_VERIFICATION = 'backup_verification',
  ACCOUNT_RECONCILIATION = 'account_reconciliation',
  DATA_EXPORT = 'data_export',
  RECURRING_RUN = 'recurring_run',
  ALLOWANCE_PAYOUT = 'allowance_payout',
}

export enum JobLogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

export enum OAuthProvider {
  GOOGLE = 'google',
  MICROSOFT = 'microsoft',
  GITHUB = 'github',
  APPLE = 'apple',
}

export enum EmailProvider {
  GMAIL = 'gmail',
  OUTLOOK = 'outlook',
  YAHOO = 'yahoo',
  IMAP = 'imap',
  OTHER = 'other',
}

export enum EmailConnectionStatus {
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  SYNCING = 'syncing',
  ERROR = 'error',
  EXPIRED = 'expired',
}

export enum EmailParsingStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCESS = 'success',
  FAILED = 'failed',
  SKIPPED = 'skipped',
  MANUALLY_EDITED = 'manually_edited',
}

export enum DocumentProcessingStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum DocumentProcessingProvider {
  OPENAI = 'openai',
  GEMINI = 'gemini',
  OCR_SPACE = 'ocr_space',
  ANTHROPIC = 'anthropic',
  LOCAL = 'local',
}

export enum DocumentReviewStatus {
  PENDING = 'pending',
  RESOLVED = 'resolved',
}

export enum ImportSourceKind {
  CSV = 'csv',
  EXCEL = 'excel',
  PDF = 'pdf',
  EMAIL = 'email',
  API = 'api',
  OFX = 'ofx',
}

export enum ImportStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  PARTIALLY_COMPLETED = 'partially_completed',
  FAILED = 'failed',
}

export enum InvitationKind {
  APP = 'app',
  LEDGER_GROUP = 'ledger_group',
  HOUSEHOLD = 'household',
}

export enum InvitationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  EXPIRED = 'expired',
  REVOKED = 'revoked',
}

export enum ConnectionStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  BLOCKED = 'blocked',
}

export enum ReportKind {
  CUSTOM = 'custom',
  MONTHLY_SUMMARY = 'monthly_summary',
  TAX_REPORT = 'tax_report',
  YEAR_OVER_YEAR = 'year_over_year',
  MONTH_OVER_MONTH = 'month_over_month',
  QUARTER_OVER_QUARTER = 'quarter_over_quarter',
  BUDGET_VS_ACTUAL = 'budget_vs_actual',
  CATEGORY_SPENDING = 'category_spending',
  INVESTMENT_PERFORMANCE = 'investment_performance',
  LEDGER_SETTLEMENT = 'ledger_settlement',
  CASH_FLOW = 'cash_flow',
  NET_WORTH = 'net_worth',
  PROFIT_LOSS = 'profit_loss',
}

export enum ReportFormat {
  PDF = 'pdf',
  EXCEL = 'excel',
  CSV = 'csv',
  JSON = 'json',
}

export enum GeneratedReportStatus {
  PENDING = 'pending',
  GENERATING = 'generating',
  COMPLETED = 'completed',
  FAILED = 'failed',
  EXPIRED = 'expired',
}

export enum ChatMessageRole {
  USER = 'user',
  ASSISTANT = 'assistant',
  SYSTEM = 'system',
  TOOL = 'tool',
}

export enum AIProvider {
  OPENAI = 'openai',
  ANTHROPIC = 'anthropic',
  OLLAMA = 'ollama',
  GEMINI = 'gemini',
  NONE = 'none',
}

export enum AICategorizationFeedbackKind {
  ACCEPT = 'accept',
  REJECT = 'reject',
  CORRECT = 'correct',
}

export enum ApiTokenScope {
  READ = 'read',
  WRITE = 'write',
  ADMIN = 'admin',
}

export enum PhoneVerificationKind {
  LOGIN = 'login',
  VERIFICATION = 'verification',
}

export enum PromoCodeKind {
  PERCENTAGE = 'percentage',
  FIXED_AMOUNT = 'fixed_amount',
  FREE_TRIAL = 'free_trial',
}

export enum PromoCodeStatus {
  ACTIVE = 'active',
  EXPIRED = 'expired',
  DISABLED = 'disabled',
  USED_UP = 'used_up',
}

export enum AddonKind {
  EXTRA_STORAGE = 'extra_storage',
  EXTRA_TRANSACTIONS = 'extra_transactions',
  EXTRA_API_CALLS = 'extra_api_calls',
  EXTRA_USERS = 'extra_users',
  EXTRA_REPORTS = 'extra_reports',
  PRIORITY_SUPPORT = 'priority_support',
  CUSTOM_FEATURE = 'custom_feature',
}

export enum AddonStatus {
  ACTIVE = 'active',
  EXPIRED = 'expired',
  CANCELED = 'canceled',
}

export enum InvoiceStatus {
  DRAFT = 'draft',
  OPEN = 'open',
  PAID = 'paid',
  VOID = 'void',
  UNCOLLECTIBLE = 'uncollectible',
}

export enum ReconciliationStatus {
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum ReconciliationMatchConfidence {
  EXACT = 'exact',
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
  MANUAL = 'manual',
}

export enum ReminderKind {
  BILL = 'bill',
  REPAYMENT = 'repayment',
  GOAL = 'goal',
  CUSTOM = 'custom',
}

export enum ReminderStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}
