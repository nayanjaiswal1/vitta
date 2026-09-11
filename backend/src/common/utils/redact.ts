import { ApiTokenScope } from '@database/entities';

// Fields that must never leave the server via an MCP tool response, regardless of scope.
const ALWAYS_DROP = [
  'statementPassword',
  'alternateAccountNumbers',
  'iban',
  'swiftCode',
  'routingNumber',
  'matchingKeywords',
];

// Fields masked to their last few characters unless the caller holds ADMIN scope.
const MASK_UNLESS_ADMIN = ['ifscCode', 'accountNumberLast4'];

// Internal bookkeeping on every account row that's never relevant to an MCP caller's
// next action (reconciliation/dedup/import-matching machinery, not account data).
const ACCOUNT_NOISE_FIELDS = [
  'reconciliationStatus',
  'lastReconciledAt',
  'lastReconciledBalance',
  'isTemporary',
  'tempAccountSource',
  'linkedToAccountId',
  'statementMetadata',
  'matchingConfidence',
];

// Row-versioning/soft-delete bookkeeping present on every entity, dropped everywhere.
const GENERIC_NOISE_FIELDS = ['deletedAt', 'version'];

// Masked wherever they appear (not just inside an account-shaped object) — e.g.
// accounts_list's `summary.totalBalance` aggregate is a sibling of `accounts`, not a
// field on an individual account, but it's derived straight from those balances.
const BALANCE_FIELDS = ['balance', 'totalBalance'];

function maskTail(value: string, visible = 4): string {
  return `••••${value.slice(-visible)}`;
}

function isAccountShape(value: unknown): value is Record<string, any> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !(value instanceof Date) &&
    ('accountNumberLast4' in (value as object) || 'bankName' in (value as object))
  );
}

/**
 * Recursively redacts any account-shaped object (top-level or nested, e.g. inside a
 * transaction) found in an MCP tool result. Non-account objects (analytics/budget
 * aggregates, transactions without an embedded account, etc.) pass through untouched.
 */
export function redactMcpResult(value: any, scopes: ApiTokenScope[], maskBalances: boolean): any {
  if (Array.isArray(value)) {
    return value.map((item) => redactMcpResult(item, scopes, maskBalances));
  }

  if (!value || typeof value !== 'object' || value instanceof Date) {
    return value;
  }

  const isAdmin = scopes.includes(ApiTokenScope.ADMIN);
  const out: Record<string, any> = { ...value };

  for (const key of GENERIC_NOISE_FIELDS) delete out[key];

  if (isAccountShape(out)) {
    for (const key of ALWAYS_DROP) delete out[key];
    for (const key of ACCOUNT_NOISE_FIELDS) delete out[key];
    if (!isAdmin) {
      for (const key of MASK_UNLESS_ADMIN) {
        if (typeof out[key] === 'string' && out[key]) out[key] = maskTail(out[key]);
      }
    }
  }

  // Drop fields that were never set, not fields deliberately masked to null below —
  // masking must run after this so a hidden balance still reaches the caller as `null`
  // rather than vanishing (which would read as "field doesn't exist" instead of "hidden").
  for (const key of Object.keys(out)) {
    const v = out[key];
    if (v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) {
      delete out[key];
    }
  }

  if (!isAdmin && maskBalances) {
    for (const key of BALANCE_FIELDS) {
      if (typeof out[key] === 'number') out[key] = null;
    }
  }

  for (const key of Object.keys(out)) {
    out[key] = redactMcpResult(out[key], scopes, maskBalances);
  }
  return out;
}

// --- PII scrubbing for outbound content to third-party AI providers (email parsing) ---

const RE_IFSC = /\b[A-Z]{4}0[A-Z0-9]{6}\b/g;
const RE_CARD = /\b(?:\d[ -]*?){13,19}\b/g;
const RE_DIGIT_RUN = /\b\d{6,}\b/g;
const RE_PHONE = /\b(?:\+?91[- ]?)?[6-9]\d{9}\b/g;
const RE_UPI_VPA = /\b[\w.-]{2,}@[a-z]{3,}\b/gi;

function keepLast4(match: string): string {
  const digits = match.replace(/\D/g, '');
  return digits.length >= 4 ? `••••${digits.slice(-4)}` : '••••';
}

/**
 * Strips account numbers, IFSC/card numbers, phone numbers, and UPI IDs from free text
 * before it is sent to an external AI provider. Amounts, dates, and merchant names are
 * left intact since they are the extraction target.
 */
export function redactPii(text: string): string {
  if (!text) return text;
  return text
    .replace(RE_IFSC, '[IFSC]')
    .replace(RE_CARD, keepLast4)
    .replace(RE_PHONE, '[PHONE]')
    .replace(RE_UPI_VPA, '[UPI_ID]')
    .replace(RE_DIGIT_RUN, keepLast4);
}
