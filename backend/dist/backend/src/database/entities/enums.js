"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatMessageRole = exports.GeneratedReportStatus = exports.ReportFormat = exports.ReportKind = exports.ConnectionStatus = exports.InvitationStatus = exports.InvitationKind = exports.ImportStatus = exports.ImportSourceKind = exports.DocumentReviewStatus = exports.DocumentProcessingProvider = exports.DocumentProcessingStatus = exports.EmailParsingStatus = exports.EmailConnectionStatus = exports.EmailProvider = exports.OAuthProvider = exports.JobLogLevel = exports.JobKind = exports.JobPriority = exports.JobStatus = exports.AuditAction = exports.AuditEntityKind = exports.NotificationStatus = exports.NotificationKind = exports.PrivacyRuleKind = exports.AllowanceFrequency = exports.SpendingLimitKind = exports.SpendingLimitPeriod = exports.HouseholdInvitationStatus = exports.HouseholdMemberStatus = exports.HouseholdRole = exports.LedgerEntryKind = exports.LedgerSplitType = exports.LedgerMemberRole = exports.LedgerGroupType = exports.InvestmentInstrument = exports.BudgetScope = exports.RecurrenceStatus = exports.RecurrencePeriod = exports.PaymentMode = exports.TransactionSource = exports.TransactionStatus = exports.TransactionType = exports.CategoryKind = exports.AccountReconciliationStatus = exports.AccountType = exports.BillingCycle = exports.SubscriptionStatus = exports.SubscriptionTier = exports.UserRole = void 0;
exports.ReminderStatus = exports.ReminderKind = exports.ReconciliationMatchConfidence = exports.ReconciliationStatus = exports.InvoiceStatus = exports.AddonStatus = exports.AddonKind = exports.PromoCodeStatus = exports.PromoCodeKind = exports.PhoneVerificationKind = exports.ApiTokenScope = exports.AICategorizationFeedbackKind = exports.AIProvider = void 0;
var UserRole;
(function (UserRole) {
    UserRole["USER"] = "user";
    UserRole["ADMIN"] = "admin";
    UserRole["SUPER_ADMIN"] = "super_admin";
})(UserRole || (exports.UserRole = UserRole = {}));
var SubscriptionTier;
(function (SubscriptionTier) {
    SubscriptionTier["FREE"] = "free";
    SubscriptionTier["BASIC"] = "basic";
    SubscriptionTier["PREMIUM"] = "premium";
    SubscriptionTier["ENTERPRISE"] = "enterprise";
})(SubscriptionTier || (exports.SubscriptionTier = SubscriptionTier = {}));
var SubscriptionStatus;
(function (SubscriptionStatus) {
    SubscriptionStatus["TRIALING"] = "trialing";
    SubscriptionStatus["ACTIVE"] = "active";
    SubscriptionStatus["PAST_DUE"] = "past_due";
    SubscriptionStatus["CANCELED"] = "canceled";
    SubscriptionStatus["EXPIRED"] = "expired";
})(SubscriptionStatus || (exports.SubscriptionStatus = SubscriptionStatus = {}));
var BillingCycle;
(function (BillingCycle) {
    BillingCycle["MONTHLY"] = "monthly";
    BillingCycle["YEARLY"] = "yearly";
})(BillingCycle || (exports.BillingCycle = BillingCycle = {}));
var AccountType;
(function (AccountType) {
    AccountType["BANK"] = "bank";
    AccountType["WALLET"] = "wallet";
    AccountType["CASH"] = "cash";
    AccountType["CARD"] = "card";
    AccountType["INVESTMENT"] = "investment";
    AccountType["LOAN"] = "loan";
    AccountType["OTHER"] = "other";
})(AccountType || (exports.AccountType = AccountType = {}));
var AccountReconciliationStatus;
(function (AccountReconciliationStatus) {
    AccountReconciliationStatus["NONE"] = "none";
    AccountReconciliationStatus["IN_PROGRESS"] = "in_progress";
    AccountReconciliationStatus["RECONCILED"] = "reconciled";
})(AccountReconciliationStatus || (exports.AccountReconciliationStatus = AccountReconciliationStatus = {}));
var CategoryKind;
(function (CategoryKind) {
    CategoryKind["INCOME"] = "income";
    CategoryKind["EXPENSE"] = "expense";
    CategoryKind["BOTH"] = "both";
})(CategoryKind || (exports.CategoryKind = CategoryKind = {}));
var TransactionType;
(function (TransactionType) {
    TransactionType["INCOME"] = "income";
    TransactionType["EXPENSE"] = "expense";
    TransactionType["TRANSFER"] = "transfer";
})(TransactionType || (exports.TransactionType = TransactionType = {}));
var TransactionStatus;
(function (TransactionStatus) {
    TransactionStatus["DRAFT"] = "draft";
    TransactionStatus["PENDING_REVIEW"] = "pending_review";
    TransactionStatus["CONFIRMED"] = "confirmed";
    TransactionStatus["SETTLED"] = "settled";
    TransactionStatus["CANCELLED"] = "cancelled";
})(TransactionStatus || (exports.TransactionStatus = TransactionStatus = {}));
var TransactionSource;
(function (TransactionSource) {
    TransactionSource["MANUAL"] = "manual";
    TransactionSource["IMPORT_FILE"] = "import_file";
    TransactionSource["IMPORT_EMAIL"] = "import_email";
    TransactionSource["IMPORT_DOCUMENT"] = "import_document";
    TransactionSource["API"] = "api";
    TransactionSource["CHAT"] = "chat";
    TransactionSource["RECURRING"] = "recurring";
    TransactionSource["LEDGER_SETTLEMENT"] = "ledger_settlement";
})(TransactionSource || (exports.TransactionSource = TransactionSource = {}));
var PaymentMode;
(function (PaymentMode) {
    PaymentMode["CASH"] = "cash";
    PaymentMode["CARD"] = "card";
    PaymentMode["BANK_TRANSFER"] = "bank_transfer";
    PaymentMode["CHECK"] = "check";
    PaymentMode["DIGITAL_WALLET"] = "digital_wallet";
    PaymentMode["OTHER"] = "other";
})(PaymentMode || (exports.PaymentMode = PaymentMode = {}));
var RecurrencePeriod;
(function (RecurrencePeriod) {
    RecurrencePeriod["DAILY"] = "daily";
    RecurrencePeriod["WEEKLY"] = "weekly";
    RecurrencePeriod["BIWEEKLY"] = "biweekly";
    RecurrencePeriod["MONTHLY"] = "monthly";
    RecurrencePeriod["QUARTERLY"] = "quarterly";
    RecurrencePeriod["YEARLY"] = "yearly";
    RecurrencePeriod["CUSTOM"] = "custom";
})(RecurrencePeriod || (exports.RecurrencePeriod = RecurrencePeriod = {}));
var RecurrenceStatus;
(function (RecurrenceStatus) {
    RecurrenceStatus["ACTIVE"] = "active";
    RecurrenceStatus["PAUSED"] = "paused";
    RecurrenceStatus["COMPLETED"] = "completed";
    RecurrenceStatus["CANCELLED"] = "cancelled";
})(RecurrenceStatus || (exports.RecurrenceStatus = RecurrenceStatus = {}));
var BudgetScope;
(function (BudgetScope) {
    BudgetScope["OVERALL"] = "overall";
    BudgetScope["CATEGORY"] = "category";
    BudgetScope["TAG"] = "tag";
    BudgetScope["ACCOUNT"] = "account";
    BudgetScope["GROUP"] = "group";
})(BudgetScope || (exports.BudgetScope = BudgetScope = {}));
var InvestmentInstrument;
(function (InvestmentInstrument) {
    InvestmentInstrument["STOCK"] = "stock";
    InvestmentInstrument["ETF"] = "etf";
    InvestmentInstrument["MUTUAL_FUND"] = "mutual_fund";
    InvestmentInstrument["BOND"] = "bond";
    InvestmentInstrument["CRYPTO"] = "crypto";
    InvestmentInstrument["FIXED_DEPOSIT"] = "fixed_deposit";
    InvestmentInstrument["REAL_ESTATE"] = "real_estate";
    InvestmentInstrument["PRECIOUS_METAL"] = "precious_metal";
    InvestmentInstrument["OTHER"] = "other";
})(InvestmentInstrument || (exports.InvestmentInstrument = InvestmentInstrument = {}));
var LedgerGroupType;
(function (LedgerGroupType) {
    LedgerGroupType["ONE_TO_ONE"] = "one_to_one";
    LedgerGroupType["GROUP"] = "group";
    LedgerGroupType["TRIP"] = "trip";
    LedgerGroupType["HOUSEHOLD"] = "household";
})(LedgerGroupType || (exports.LedgerGroupType = LedgerGroupType = {}));
var LedgerMemberRole;
(function (LedgerMemberRole) {
    LedgerMemberRole["OWNER"] = "owner";
    LedgerMemberRole["ADMIN"] = "admin";
    LedgerMemberRole["MEMBER"] = "member";
})(LedgerMemberRole || (exports.LedgerMemberRole = LedgerMemberRole = {}));
var LedgerSplitType;
(function (LedgerSplitType) {
    LedgerSplitType["EQUAL"] = "equal";
    LedgerSplitType["EXACT"] = "exact";
    LedgerSplitType["PERCENTAGE"] = "percentage";
    LedgerSplitType["SHARES"] = "shares";
    LedgerSplitType["FULL"] = "full";
    LedgerSplitType["ITEMIZED"] = "itemized";
})(LedgerSplitType || (exports.LedgerSplitType = LedgerSplitType = {}));
var LedgerEntryKind;
(function (LedgerEntryKind) {
    LedgerEntryKind["EXPENSE"] = "expense";
    LedgerEntryKind["SETTLEMENT"] = "settlement";
    LedgerEntryKind["TRANSFER"] = "transfer";
})(LedgerEntryKind || (exports.LedgerEntryKind = LedgerEntryKind = {}));
var HouseholdRole;
(function (HouseholdRole) {
    HouseholdRole["OWNER"] = "owner";
    HouseholdRole["CO_ADMIN"] = "co_admin";
    HouseholdRole["ADULT_MEMBER"] = "adult_member";
    HouseholdRole["TEEN"] = "teen";
    HouseholdRole["CHILD"] = "child";
    HouseholdRole["GUEST"] = "guest";
})(HouseholdRole || (exports.HouseholdRole = HouseholdRole = {}));
var HouseholdMemberStatus;
(function (HouseholdMemberStatus) {
    HouseholdMemberStatus["ACTIVE"] = "active";
    HouseholdMemberStatus["SUSPENDED"] = "suspended";
    HouseholdMemberStatus["PENDING"] = "pending";
    HouseholdMemberStatus["REMOVED"] = "removed";
})(HouseholdMemberStatus || (exports.HouseholdMemberStatus = HouseholdMemberStatus = {}));
var HouseholdInvitationStatus;
(function (HouseholdInvitationStatus) {
    HouseholdInvitationStatus["PENDING"] = "pending";
    HouseholdInvitationStatus["ACCEPTED"] = "accepted";
    HouseholdInvitationStatus["EXPIRED"] = "expired";
    HouseholdInvitationStatus["REVOKED"] = "revoked";
})(HouseholdInvitationStatus || (exports.HouseholdInvitationStatus = HouseholdInvitationStatus = {}));
var SpendingLimitPeriod;
(function (SpendingLimitPeriod) {
    SpendingLimitPeriod["DAILY"] = "daily";
    SpendingLimitPeriod["WEEKLY"] = "weekly";
    SpendingLimitPeriod["MONTHLY"] = "monthly";
    SpendingLimitPeriod["CUSTOM"] = "custom";
})(SpendingLimitPeriod || (exports.SpendingLimitPeriod = SpendingLimitPeriod = {}));
var SpendingLimitKind;
(function (SpendingLimitKind) {
    SpendingLimitKind["HARD"] = "hard";
    SpendingLimitKind["SOFT"] = "soft";
    SpendingLimitKind["ALERT_ONLY"] = "alert_only";
})(SpendingLimitKind || (exports.SpendingLimitKind = SpendingLimitKind = {}));
var AllowanceFrequency;
(function (AllowanceFrequency) {
    AllowanceFrequency["DAILY"] = "daily";
    AllowanceFrequency["WEEKLY"] = "weekly";
    AllowanceFrequency["BIWEEKLY"] = "biweekly";
    AllowanceFrequency["MONTHLY"] = "monthly";
})(AllowanceFrequency || (exports.AllowanceFrequency = AllowanceFrequency = {}));
var PrivacyRuleKind;
(function (PrivacyRuleKind) {
    PrivacyRuleKind["HIDE_AMOUNT"] = "hide_amount";
    PrivacyRuleKind["HIDE_DESCRIPTION"] = "hide_description";
    PrivacyRuleKind["HIDE_CATEGORY"] = "hide_category";
    PrivacyRuleKind["HIDE_COMPLETELY"] = "hide_completely";
})(PrivacyRuleKind || (exports.PrivacyRuleKind = PrivacyRuleKind = {}));
var NotificationKind;
(function (NotificationKind) {
    NotificationKind["BUDGET_ALERT"] = "budget_alert";
    NotificationKind["SPENDING_LIMIT_WARNING"] = "spending_limit_warning";
    NotificationKind["SPENDING_LIMIT_EXCEEDED"] = "spending_limit_exceeded";
    NotificationKind["PAYMENT_REMINDER"] = "payment_reminder";
    NotificationKind["DUE_REPAYMENT"] = "due_repayment";
    NotificationKind["RECURRING_TRANSACTION_CREATED"] = "recurring_transaction_created";
    NotificationKind["LEDGER_EXPENSE_ADDED"] = "ledger_expense_added";
    NotificationKind["LEDGER_SETTLEMENT_REQUESTED"] = "ledger_settlement_requested";
    NotificationKind["LEDGER_SETTLEMENT_COMPLETED"] = "ledger_settlement_completed";
    NotificationKind["ALLOWANCE_CREATED"] = "allowance_created";
    NotificationKind["ALLOWANCE_UPDATED"] = "allowance_updated";
    NotificationKind["ALLOWANCE_PAID"] = "allowance_paid";
    NotificationKind["ALLOWANCE_PAYMENT_FAILED"] = "allowance_payment_failed";
    NotificationKind["HOUSEHOLD_ROLE_CHANGED"] = "household_role_changed";
    NotificationKind["HOUSEHOLD_INVITATION"] = "household_invitation";
    NotificationKind["REMOVED_FROM_HOUSEHOLD"] = "removed_from_household";
    NotificationKind["CONNECTION_REQUEST"] = "connection_request";
    NotificationKind["CONNECTION_ACCEPTED"] = "connection_accepted";
    NotificationKind["INVITATION_ACCEPTED"] = "invitation_accepted";
    NotificationKind["AI_INSIGHT"] = "ai_insight";
    NotificationKind["ANOMALY_DETECTED"] = "anomaly_detected";
    NotificationKind["IMPORT_COMPLETED"] = "import_completed";
    NotificationKind["EMAIL_SYNC_COMPLETED"] = "email_sync_completed";
    NotificationKind["SYSTEM"] = "system";
    NotificationKind["SUBSCRIPTION_RENEWED"] = "subscription_renewed";
    NotificationKind["SUBSCRIPTION_EXPIRING"] = "subscription_expiring";
    NotificationKind["ACCOUNT_SUSPENDED"] = "account_suspended";
    NotificationKind["ACCOUNT_RESTORED"] = "account_restored";
})(NotificationKind || (exports.NotificationKind = NotificationKind = {}));
var NotificationStatus;
(function (NotificationStatus) {
    NotificationStatus["UNREAD"] = "unread";
    NotificationStatus["READ"] = "read";
    NotificationStatus["DISMISSED"] = "dismissed";
})(NotificationStatus || (exports.NotificationStatus = NotificationStatus = {}));
var AuditEntityKind;
(function (AuditEntityKind) {
    AuditEntityKind["USER"] = "user";
    AuditEntityKind["SESSION"] = "session";
    AuditEntityKind["ACCOUNT"] = "account";
    AuditEntityKind["TRANSACTION"] = "transaction";
    AuditEntityKind["CATEGORY"] = "category";
    AuditEntityKind["TAG"] = "tag";
    AuditEntityKind["BUDGET"] = "budget";
    AuditEntityKind["INVESTMENT_LOT"] = "investment_lot";
    AuditEntityKind["REMINDER"] = "reminder";
    AuditEntityKind["LEDGER_GROUP"] = "ledger_group";
    AuditEntityKind["LEDGER_ENTRY"] = "ledger_entry";
    AuditEntityKind["HOUSEHOLD"] = "household";
    AuditEntityKind["HOUSEHOLD_MEMBER"] = "household_member";
    AuditEntityKind["ALLOWANCE"] = "allowance";
    AuditEntityKind["SPENDING_LIMIT"] = "spending_limit";
    AuditEntityKind["PRIVACY_RULE"] = "privacy_rule";
    AuditEntityKind["SUBSCRIPTION"] = "subscription";
    AuditEntityKind["INVOICE"] = "invoice";
    AuditEntityKind["API_TOKEN"] = "api_token";
    AuditEntityKind["OAUTH_CONNECTION"] = "oauth_connection";
    AuditEntityKind["EMAIL_CONNECTION"] = "email_connection";
    AuditEntityKind["DOCUMENT_PROCESSING_REQUEST"] = "document_processing_request";
    AuditEntityKind["REPORT"] = "report";
    AuditEntityKind["RECONCILIATION"] = "reconciliation";
    AuditEntityKind["AI_CONFIG"] = "ai_config";
    AuditEntityKind["FEATURE_FLAG"] = "feature_flag";
    AuditEntityKind["USER_FEATURE_OVERRIDE"] = "user_feature_override";
})(AuditEntityKind || (exports.AuditEntityKind = AuditEntityKind = {}));
var AuditAction;
(function (AuditAction) {
    AuditAction["CREATE"] = "create";
    AuditAction["UPDATE"] = "update";
    AuditAction["DELETE"] = "delete";
    AuditAction["RESTORE"] = "restore";
    AuditAction["LOGIN"] = "login";
    AuditAction["LOGOUT"] = "logout";
    AuditAction["LOGIN_FAILED"] = "login_failed";
    AuditAction["PASSWORD_CHANGED"] = "password_changed";
    AuditAction["PASSWORD_RESET_REQUESTED"] = "password_reset_requested";
    AuditAction["TWO_FACTOR_ENABLED"] = "two_factor_enabled";
    AuditAction["TWO_FACTOR_DISABLED"] = "two_factor_disabled";
    AuditAction["EXPORT"] = "export";
    AuditAction["IMPORT"] = "import";
    AuditAction["ROLE_CHANGED"] = "role_changed";
    AuditAction["OWNERSHIP_TRANSFERRED"] = "ownership_transferred";
    AuditAction["INVITATION_SENT"] = "invitation_sent";
    AuditAction["INVITATION_ACCEPTED"] = "invitation_accepted";
    AuditAction["INVITATION_REVOKED"] = "invitation_revoked";
    AuditAction["MEMBER_REMOVED"] = "member_removed";
    AuditAction["MEMBER_SUSPENDED"] = "member_suspended";
    AuditAction["MEMBER_RESTORED"] = "member_restored";
    AuditAction["SETTLED"] = "settled";
    AuditAction["RECONCILED"] = "reconciled";
    AuditAction["REVIEWED"] = "reviewed";
    AuditAction["ENCRYPTION_KEY_ROTATED"] = "encryption_key_rotated";
    AuditAction["MCP_TOOL_CALLED"] = "mcp_tool_called";
})(AuditAction || (exports.AuditAction = AuditAction = {}));
var JobStatus;
(function (JobStatus) {
    JobStatus["WAITING"] = "waiting";
    JobStatus["ACTIVE"] = "active";
    JobStatus["DELAYED"] = "delayed";
    JobStatus["PAUSED"] = "paused";
    JobStatus["COMPLETED"] = "completed";
    JobStatus["FAILED"] = "failed";
    JobStatus["STUCK"] = "stuck";
    JobStatus["CANCELLED"] = "cancelled";
})(JobStatus || (exports.JobStatus = JobStatus = {}));
var JobPriority;
(function (JobPriority) {
    JobPriority[JobPriority["LOW"] = 1] = "LOW";
    JobPriority[JobPriority["NORMAL"] = 2] = "NORMAL";
    JobPriority[JobPriority["HIGH"] = 3] = "HIGH";
    JobPriority[JobPriority["CRITICAL"] = 4] = "CRITICAL";
})(JobPriority || (exports.JobPriority = JobPriority = {}));
var JobKind;
(function (JobKind) {
    JobKind["EMAIL_SYNC"] = "email_sync";
    JobKind["TRANSACTION_IMPORT"] = "transaction_import";
    JobKind["DOCUMENT_PROCESSING"] = "document_processing";
    JobKind["REPORT_GENERATION"] = "report_generation";
    JobKind["INSIGHTS_GENERATION"] = "insights_generation";
    JobKind["BUDGET_REFRESH"] = "budget_refresh";
    JobKind["NOTIFICATION_DIGEST"] = "notification_digest";
    JobKind["CACHE_CLEANUP"] = "cache_cleanup";
    JobKind["BACKUP_VERIFICATION"] = "backup_verification";
    JobKind["ACCOUNT_RECONCILIATION"] = "account_reconciliation";
    JobKind["DATA_EXPORT"] = "data_export";
    JobKind["RECURRING_RUN"] = "recurring_run";
    JobKind["ALLOWANCE_PAYOUT"] = "allowance_payout";
})(JobKind || (exports.JobKind = JobKind = {}));
var JobLogLevel;
(function (JobLogLevel) {
    JobLogLevel["DEBUG"] = "debug";
    JobLogLevel["INFO"] = "info";
    JobLogLevel["WARN"] = "warn";
    JobLogLevel["ERROR"] = "error";
})(JobLogLevel || (exports.JobLogLevel = JobLogLevel = {}));
var OAuthProvider;
(function (OAuthProvider) {
    OAuthProvider["GOOGLE"] = "google";
    OAuthProvider["MICROSOFT"] = "microsoft";
    OAuthProvider["GITHUB"] = "github";
    OAuthProvider["APPLE"] = "apple";
})(OAuthProvider || (exports.OAuthProvider = OAuthProvider = {}));
var EmailProvider;
(function (EmailProvider) {
    EmailProvider["GMAIL"] = "gmail";
    EmailProvider["OUTLOOK"] = "outlook";
    EmailProvider["YAHOO"] = "yahoo";
    EmailProvider["IMAP"] = "imap";
    EmailProvider["OTHER"] = "other";
})(EmailProvider || (exports.EmailProvider = EmailProvider = {}));
var EmailConnectionStatus;
(function (EmailConnectionStatus) {
    EmailConnectionStatus["CONNECTED"] = "connected";
    EmailConnectionStatus["DISCONNECTED"] = "disconnected";
    EmailConnectionStatus["SYNCING"] = "syncing";
    EmailConnectionStatus["ERROR"] = "error";
    EmailConnectionStatus["EXPIRED"] = "expired";
})(EmailConnectionStatus || (exports.EmailConnectionStatus = EmailConnectionStatus = {}));
var EmailParsingStatus;
(function (EmailParsingStatus) {
    EmailParsingStatus["PENDING"] = "pending";
    EmailParsingStatus["PROCESSING"] = "processing";
    EmailParsingStatus["SUCCESS"] = "success";
    EmailParsingStatus["FAILED"] = "failed";
    EmailParsingStatus["SKIPPED"] = "skipped";
    EmailParsingStatus["MANUALLY_EDITED"] = "manually_edited";
})(EmailParsingStatus || (exports.EmailParsingStatus = EmailParsingStatus = {}));
var DocumentProcessingStatus;
(function (DocumentProcessingStatus) {
    DocumentProcessingStatus["PENDING"] = "pending";
    DocumentProcessingStatus["PROCESSING"] = "processing";
    DocumentProcessingStatus["COMPLETED"] = "completed";
    DocumentProcessingStatus["FAILED"] = "failed";
})(DocumentProcessingStatus || (exports.DocumentProcessingStatus = DocumentProcessingStatus = {}));
var DocumentProcessingProvider;
(function (DocumentProcessingProvider) {
    DocumentProcessingProvider["OPENAI"] = "openai";
    DocumentProcessingProvider["GEMINI"] = "gemini";
    DocumentProcessingProvider["OCR_SPACE"] = "ocr_space";
    DocumentProcessingProvider["ANTHROPIC"] = "anthropic";
    DocumentProcessingProvider["LOCAL"] = "local";
})(DocumentProcessingProvider || (exports.DocumentProcessingProvider = DocumentProcessingProvider = {}));
var DocumentReviewStatus;
(function (DocumentReviewStatus) {
    DocumentReviewStatus["PENDING"] = "pending";
    DocumentReviewStatus["RESOLVED"] = "resolved";
})(DocumentReviewStatus || (exports.DocumentReviewStatus = DocumentReviewStatus = {}));
var ImportSourceKind;
(function (ImportSourceKind) {
    ImportSourceKind["CSV"] = "csv";
    ImportSourceKind["EXCEL"] = "excel";
    ImportSourceKind["PDF"] = "pdf";
    ImportSourceKind["EMAIL"] = "email";
    ImportSourceKind["API"] = "api";
    ImportSourceKind["OFX"] = "ofx";
})(ImportSourceKind || (exports.ImportSourceKind = ImportSourceKind = {}));
var ImportStatus;
(function (ImportStatus) {
    ImportStatus["PENDING"] = "pending";
    ImportStatus["PROCESSING"] = "processing";
    ImportStatus["COMPLETED"] = "completed";
    ImportStatus["PARTIALLY_COMPLETED"] = "partially_completed";
    ImportStatus["FAILED"] = "failed";
})(ImportStatus || (exports.ImportStatus = ImportStatus = {}));
var InvitationKind;
(function (InvitationKind) {
    InvitationKind["APP"] = "app";
    InvitationKind["LEDGER_GROUP"] = "ledger_group";
    InvitationKind["HOUSEHOLD"] = "household";
})(InvitationKind || (exports.InvitationKind = InvitationKind = {}));
var InvitationStatus;
(function (InvitationStatus) {
    InvitationStatus["PENDING"] = "pending";
    InvitationStatus["ACCEPTED"] = "accepted";
    InvitationStatus["EXPIRED"] = "expired";
    InvitationStatus["REVOKED"] = "revoked";
})(InvitationStatus || (exports.InvitationStatus = InvitationStatus = {}));
var ConnectionStatus;
(function (ConnectionStatus) {
    ConnectionStatus["PENDING"] = "pending";
    ConnectionStatus["ACCEPTED"] = "accepted";
    ConnectionStatus["BLOCKED"] = "blocked";
})(ConnectionStatus || (exports.ConnectionStatus = ConnectionStatus = {}));
var ReportKind;
(function (ReportKind) {
    ReportKind["CUSTOM"] = "custom";
    ReportKind["MONTHLY_SUMMARY"] = "monthly_summary";
    ReportKind["TAX_REPORT"] = "tax_report";
    ReportKind["YEAR_OVER_YEAR"] = "year_over_year";
    ReportKind["MONTH_OVER_MONTH"] = "month_over_month";
    ReportKind["QUARTER_OVER_QUARTER"] = "quarter_over_quarter";
    ReportKind["BUDGET_VS_ACTUAL"] = "budget_vs_actual";
    ReportKind["CATEGORY_SPENDING"] = "category_spending";
    ReportKind["INVESTMENT_PERFORMANCE"] = "investment_performance";
    ReportKind["LEDGER_SETTLEMENT"] = "ledger_settlement";
    ReportKind["CASH_FLOW"] = "cash_flow";
    ReportKind["NET_WORTH"] = "net_worth";
    ReportKind["PROFIT_LOSS"] = "profit_loss";
})(ReportKind || (exports.ReportKind = ReportKind = {}));
var ReportFormat;
(function (ReportFormat) {
    ReportFormat["PDF"] = "pdf";
    ReportFormat["EXCEL"] = "excel";
    ReportFormat["CSV"] = "csv";
    ReportFormat["JSON"] = "json";
})(ReportFormat || (exports.ReportFormat = ReportFormat = {}));
var GeneratedReportStatus;
(function (GeneratedReportStatus) {
    GeneratedReportStatus["PENDING"] = "pending";
    GeneratedReportStatus["GENERATING"] = "generating";
    GeneratedReportStatus["COMPLETED"] = "completed";
    GeneratedReportStatus["FAILED"] = "failed";
    GeneratedReportStatus["EXPIRED"] = "expired";
})(GeneratedReportStatus || (exports.GeneratedReportStatus = GeneratedReportStatus = {}));
var ChatMessageRole;
(function (ChatMessageRole) {
    ChatMessageRole["USER"] = "user";
    ChatMessageRole["ASSISTANT"] = "assistant";
    ChatMessageRole["SYSTEM"] = "system";
    ChatMessageRole["TOOL"] = "tool";
})(ChatMessageRole || (exports.ChatMessageRole = ChatMessageRole = {}));
var AIProvider;
(function (AIProvider) {
    AIProvider["OPENAI"] = "openai";
    AIProvider["ANTHROPIC"] = "anthropic";
    AIProvider["OLLAMA"] = "ollama";
    AIProvider["GEMINI"] = "gemini";
    AIProvider["NONE"] = "none";
})(AIProvider || (exports.AIProvider = AIProvider = {}));
var AICategorizationFeedbackKind;
(function (AICategorizationFeedbackKind) {
    AICategorizationFeedbackKind["ACCEPT"] = "accept";
    AICategorizationFeedbackKind["REJECT"] = "reject";
    AICategorizationFeedbackKind["CORRECT"] = "correct";
})(AICategorizationFeedbackKind || (exports.AICategorizationFeedbackKind = AICategorizationFeedbackKind = {}));
var ApiTokenScope;
(function (ApiTokenScope) {
    ApiTokenScope["READ"] = "read";
    ApiTokenScope["WRITE"] = "write";
    ApiTokenScope["ADMIN"] = "admin";
})(ApiTokenScope || (exports.ApiTokenScope = ApiTokenScope = {}));
var PhoneVerificationKind;
(function (PhoneVerificationKind) {
    PhoneVerificationKind["LOGIN"] = "login";
    PhoneVerificationKind["VERIFICATION"] = "verification";
})(PhoneVerificationKind || (exports.PhoneVerificationKind = PhoneVerificationKind = {}));
var PromoCodeKind;
(function (PromoCodeKind) {
    PromoCodeKind["PERCENTAGE"] = "percentage";
    PromoCodeKind["FIXED_AMOUNT"] = "fixed_amount";
    PromoCodeKind["FREE_TRIAL"] = "free_trial";
})(PromoCodeKind || (exports.PromoCodeKind = PromoCodeKind = {}));
var PromoCodeStatus;
(function (PromoCodeStatus) {
    PromoCodeStatus["ACTIVE"] = "active";
    PromoCodeStatus["EXPIRED"] = "expired";
    PromoCodeStatus["DISABLED"] = "disabled";
    PromoCodeStatus["USED_UP"] = "used_up";
})(PromoCodeStatus || (exports.PromoCodeStatus = PromoCodeStatus = {}));
var AddonKind;
(function (AddonKind) {
    AddonKind["EXTRA_STORAGE"] = "extra_storage";
    AddonKind["EXTRA_TRANSACTIONS"] = "extra_transactions";
    AddonKind["EXTRA_API_CALLS"] = "extra_api_calls";
    AddonKind["EXTRA_USERS"] = "extra_users";
    AddonKind["EXTRA_REPORTS"] = "extra_reports";
    AddonKind["PRIORITY_SUPPORT"] = "priority_support";
    AddonKind["CUSTOM_FEATURE"] = "custom_feature";
})(AddonKind || (exports.AddonKind = AddonKind = {}));
var AddonStatus;
(function (AddonStatus) {
    AddonStatus["ACTIVE"] = "active";
    AddonStatus["EXPIRED"] = "expired";
    AddonStatus["CANCELED"] = "canceled";
})(AddonStatus || (exports.AddonStatus = AddonStatus = {}));
var InvoiceStatus;
(function (InvoiceStatus) {
    InvoiceStatus["DRAFT"] = "draft";
    InvoiceStatus["OPEN"] = "open";
    InvoiceStatus["PAID"] = "paid";
    InvoiceStatus["VOID"] = "void";
    InvoiceStatus["UNCOLLECTIBLE"] = "uncollectible";
})(InvoiceStatus || (exports.InvoiceStatus = InvoiceStatus = {}));
var ReconciliationStatus;
(function (ReconciliationStatus) {
    ReconciliationStatus["IN_PROGRESS"] = "in_progress";
    ReconciliationStatus["COMPLETED"] = "completed";
    ReconciliationStatus["CANCELLED"] = "cancelled";
})(ReconciliationStatus || (exports.ReconciliationStatus = ReconciliationStatus = {}));
var ReconciliationMatchConfidence;
(function (ReconciliationMatchConfidence) {
    ReconciliationMatchConfidence["EXACT"] = "exact";
    ReconciliationMatchConfidence["HIGH"] = "high";
    ReconciliationMatchConfidence["MEDIUM"] = "medium";
    ReconciliationMatchConfidence["LOW"] = "low";
    ReconciliationMatchConfidence["MANUAL"] = "manual";
})(ReconciliationMatchConfidence || (exports.ReconciliationMatchConfidence = ReconciliationMatchConfidence = {}));
var ReminderKind;
(function (ReminderKind) {
    ReminderKind["BILL"] = "bill";
    ReminderKind["REPAYMENT"] = "repayment";
    ReminderKind["GOAL"] = "goal";
    ReminderKind["CUSTOM"] = "custom";
})(ReminderKind || (exports.ReminderKind = ReminderKind = {}));
var ReminderStatus;
(function (ReminderStatus) {
    ReminderStatus["ACTIVE"] = "active";
    ReminderStatus["COMPLETED"] = "completed";
    ReminderStatus["CANCELLED"] = "cancelled";
})(ReminderStatus || (exports.ReminderStatus = ReminderStatus = {}));
//# sourceMappingURL=enums.js.map