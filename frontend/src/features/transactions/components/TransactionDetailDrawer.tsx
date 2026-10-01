import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { accountsApi, categoriesApi } from '@services/api';
import { extractArrayData } from '@/utils/response';
import { formatDistanceToNow } from 'date-fns';
import {
  Receipt,
  Users,
  Clock3,
  Calendar,
  FileText,
  ArrowRight,
  Store,
  Tag,
  Building,
  ExternalLink,
  Link2,
  StickyNote,
  BadgePercent,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
  X,
} from 'lucide-react';
import { sourceTypeIconMap, sourceTypeLabels, sourceTypeColors } from '../utils/transactionIcons';
import { QuickMarkDropdown } from './QuickMarkDropdown';
import { TransactionIcon } from './TransactionIcon';
import { AiBulkEditPanel } from './AiBulkEditPanel';
import { useUpdateTransaction } from '../hooks/useTransactionMutations';
import {
  accountLabel,
  isInflow,
  netAmount,
  TRANSACTION_KIND_LABELS,
  transactionKind,
} from '../utils/transactionKind';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';
import { selectClassName } from '@/components/ui/select';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { ConfigDrivenActionMenu } from '@/components/transaction/ConfigDrivenActionMenu';
import {
  getFilteredActions,
  TRANSACTION_DETAIL_ACTIONS,
} from '@/config/transaction-actions.config';

interface TransactionDetailDrawerProps {
  transaction: any;
  open: boolean;
  onClose: () => void;
  onEdit: (transaction: any) => void;
  onLink?: (transaction: any) => void;
  onSplit?: (transaction: any) => void;
  /** Record cashback/a refund against this purchase (offered on expenses). */
  onAddRefund?: (transaction: any) => void;
  onDelete?: (id: string) => void;
  onHistory?: (transaction: any) => void;
  onUnmerge?: (id: string) => void;
}

const KIND_BADGE_CLASS = {
  income: 'bg-success/10 text-success',
  refund: 'bg-success/10 text-success',
  expense: 'bg-destructive/10 text-destructive',
  transfer: 'bg-info/10 text-info',
} as const;

const AI_FILL_INSTRUCTION =
  "Fill in what's missing: display name, icon, merchant and category. If this is really money moved to my own account, an investment (SIP, broker, FD, PPF…) or a card bill payment, make it a transfer to that account — and propose a new account when it doesn't exist yet. Ask me if you're not sure.";

export default function TransactionDetailDrawer({
  transaction,
  open,
  onClose,
  onEdit,
  onLink,
  onSplit,
  onAddRefund,
  onDelete,
  onHistory,
  onUnmerge,
}: TransactionDetailDrawerProps) {
  const navigate = useNavigate();
  const [splitMethod, setSplitMethod] = useState('equal');
  const [participants, setParticipants] = useState<any[]>([]);
  // The AI's suggestions for this transaction, shown inline; closed when another one opens.
  const [aiFillFor, setAiFillFor] = useState<string | null>(null);
  const aiFillOpen = !!transaction && aiFillFor === transaction.id;

  const updateTransaction = useUpdateTransaction();
  const { formatLocale } = useCurrency();
  const txnCurrency = transaction?.currency || transaction?.account?.currency;
  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAll(),
  });
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
    enabled: aiFillOpen,
  });
  const accountName = (id: string) =>
    extractArrayData<{ id: string; name: string }>(accounts).find((a) => a.id === id)?.name ||
    'Unknown';
  const kind = transaction ? transactionKind(transaction) : 'expense';

  useEffect(() => {
    if (!transaction) {
      return;
    }

    setSplitMethod(transaction.collaboration?.splitMethod || 'equal');
    setParticipants(transaction.collaboration?.participants || []);
  }, [transaction]);

  const attachments = transaction?.attachments || [];
  const activity = transaction?.activity || [];
  const collaboration = transaction?.collaboration;
  const canManageCollaboration = collaboration && collaboration.type;
  const outstanding = collaboration?.outstanding || 0;

  const handleSaveParticipants = () => {
    updateTransaction.mutate({
      id: transaction.id,
      data: {
        collaboration: {
          type: collaboration.type,
          splitMethod,
          participants,
        },
      },
    });
  };

  const linkedType = transaction?.sourceType;
  const linkedId = transaction?.sourceId;
  const isLinked = linkedType && linkedType !== 'manual' && linkedId;

  const LinkedIcon = sourceTypeIconMap[linkedType];
  const linkedLabel = sourceTypeLabels[linkedType] || 'Linked';
  const linkedColorClass = sourceTypeColors[linkedType] || 'bg-muted/10 text-muted-foreground';

  const handleNavigateToSource = () => {
    if (!isLinked) return;

    const routes: Record<string, string> = {
      investment: `/investments/${linkedId}`,
      shared_expense: `/groups/${linkedId}`,
      lend_borrow: `/lend-borrow/${linkedId}`,
      group: `/groups/${linkedId}`,
      recurring: `/transactions/${linkedId}`,
    };

    const route = routes[linkedType];
    if (route) {
      navigate(route);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent aria-describedby={transaction ? 'transaction-detail-summary' : undefined}>
        {!transaction ? (
          <div className="space-y-4 p-5" aria-busy="true" aria-live="polite">
            <span className="sr-only">Loading transaction details…</span>
            <SheetTitle className="sr-only">Transaction details</SheetTitle>
            <div className="h-6 w-24 animate-pulse rounded-full bg-muted/10" />
            <div className="h-7 w-2/3 animate-pulse rounded bg-muted/10" />
            <div className="h-8 w-1/3 animate-pulse rounded bg-muted/10" />
            <div className="grid grid-cols-2 gap-3 pt-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-muted/10" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="shrink-0 border-b border-border bg-card">
              {(() => {
                const displayName = transaction.aiDisplayName || transaction.description;
                return (
                  <div className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <TransactionIcon transaction={transaction} />
                      <div className="min-w-0 flex-1">
                        <SheetTitle className="line-clamp-2 text-lg leading-tight">
                          {displayName}
                        </SheetTitle>
                        {transaction.aiDisplayName &&
                          transaction.aiDisplayName !== transaction.description && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {transaction.description}
                            </p>
                          )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium uppercase tracking-wide ${KIND_BADGE_CLASS[kind]}`}
                          >
                            {TRANSACTION_KIND_LABELS[kind]}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            <Tag className="h-3 w-3" />
                            {transaction.category?.name || 'Uncategorized'}
                          </span>
                          {transaction.merchantName && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                              <Store className="h-3 w-3" />
                              {transaction.merchantName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <SheetDescription
                          id="transaction-detail-summary"
                          className={`text-xl font-semibold ${isInflow(kind) ? 'text-success' : 'text-foreground'}`}
                        >
                          {isInflow(kind) && '+'}
                          {formatLocale(Math.abs(netAmount(transaction)), txnCurrency)}
                        </SheetDescription>
                        {!!transaction.refundedAmount && (
                          <p className="text-xs text-muted-foreground">
                            {formatLocale(Number(transaction.amount), txnCurrency)} −{' '}
                            {formatLocale(transaction.refundedAmount, txnCurrency)} cashback
                          </p>
                        )}
                        {transaction.refundOf && (
                          <button
                            type="button"
                            className="text-xs text-primary hover:underline"
                            onClick={() =>
                              navigate(`/transactions?transactionId=${transaction.refundOf.id}`)
                            }
                          >
                            on {transaction.refundOf.description}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Badges */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {transaction.statementVerification ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success"
                          title={`Matched in ${transaction.statementVerification.label}`}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          Verified by statement ·{' '}
                          {new Date(transaction.statementVerification.at).toLocaleDateString()}
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
                          title="Not yet seen on a bank statement — sync one from Transactions → AI sync & edit"
                        >
                          <ShieldQuestion className="h-3 w-3" />
                          Not on a statement yet
                        </span>
                      )}

                      {transaction.scope && transaction.scope !== 'personal' && (
                        <span className="rounded-full bg-muted/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          {transaction.scope}
                        </span>
                      )}

                      {transaction.status && transaction.status !== 'confirmed' && (
                        <span className="rounded-full bg-warning/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-warning">
                          {transaction.status.replace(/_/g, ' ')}
                        </span>
                      )}

                      {isLinked && (
                        <Button
                          onClick={handleNavigateToSource}
                          variant="ghost"
                          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide transition hover:opacity-80 ${linkedColorClass}`}
                        >
                          <Link2 className="h-3 w-3" />
                          {linkedLabel}
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      )}
                    </div>

                    {/* Date & Paid by */}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(transaction.date).toLocaleDateString('en-US', {
                          dateStyle: 'medium',
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        {transaction.paidBy?.kind === 'participant' ? (
                          <Users className="h-3.5 w-3.5" />
                        ) : (
                          <Building className="h-3.5 w-3.5" />
                        )}
                        {kind === 'transfer'
                          ? accountLabel(transaction, accountName)
                          : transaction.paidBy?.name || transaction.account?.name || 'Unknown'}
                        {transaction.paidBy?.kind === 'participant' &&
                          transaction.paidBy.participants?.length > 0 && (
                            <span className="ml-0.5 flex -space-x-1.5">
                              {transaction.paidBy.participants.slice(0, 5).map((p: any) => (
                                <span
                                  key={p.memberId}
                                  title={p.name}
                                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-card bg-primary/20 text-[8px] font-medium text-primary"
                                >
                                  {p.name?.charAt(0)?.toUpperCase() || '?'}
                                </span>
                              ))}
                            </span>
                          )}
                      </span>
                    </div>

                    {kind === 'expense' && onAddRefund && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => onAddRefund(transaction)}
                      >
                        <BadgePercent className="h-4 w-4" />
                        Add cashback / refund
                      </Button>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Content */}
            <div className="flex-1 divide-y divide-border overflow-y-auto p-5">
              {aiFillOpen && (
                <section className="pb-5" aria-label="AI suggestions">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                      AI suggestions
                    </h3>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setAiFillFor(null)}
                      aria-label="Close AI suggestions"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <AiBulkEditPanel
                    transactions={[transaction]}
                    categories={extractArrayData(categories)}
                    onApplied={() => setAiFillFor(null)}
                    initialInstruction={AI_FILL_INSTRUCTION}
                    autoRun
                  />
                </section>
              )}
              {/* Linked Entity Section */}
              {isLinked && (
                <div className="py-4">
                  <div className="flex items-center justify-between rounded-xl bg-primary/10 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        {LinkedIcon && <LinkedIcon className="h-5 w-5 text-primary" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{linkedLabel}</p>
                        <p className="text-xs text-muted-foreground">Click to view details</p>
                      </div>
                    </div>
                    <Button
                      onClick={handleNavigateToSource}
                      variant="default"
                      size="sm"
                      className="flex items-center gap-1"
                    >
                      View
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Document Summary */}
              {transaction.documentSummary && (
                <div className="py-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold text-foreground">Document</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Merchant</p>
                      <p className="font-medium text-foreground">
                        {transaction.documentSummary.merchantName || 'Not detected'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Invoice #</p>
                      <p className="font-medium text-foreground">
                        {transaction.documentSummary.invoiceNumber || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              {(transaction.notes || transaction.reviewNotes) && (
                <div className="py-4">
                  <div className="mb-3 flex items-center gap-2">
                    <StickyNote className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold text-foreground">Notes</h3>
                  </div>
                  {transaction.reviewNotes && (
                    <div className="mb-2">
                      <p className="text-xs font-medium text-warning">Review Notes</p>
                      <p className="text-sm text-foreground">{transaction.reviewNotes}</p>
                    </div>
                  )}
                  {transaction.notes && (
                    <p className="text-sm text-foreground">{transaction.notes}</p>
                  )}
                </div>
              )}

              {/* Collaboration */}
              {canManageCollaboration && (
                <div className="py-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-sm font-semibold text-foreground">
                        {collaboration.type === 'shared_expense' ? 'Shared Expense' : 'Lend/Borrow'}
                      </h3>
                    </div>
                    <span className="rounded-full bg-warning/10 px-2 py-1 text-xs font-medium text-warning">
                      Outstanding: {formatLocale(Number(outstanding), txnCurrency)}
                    </span>
                  </div>

                  <div className="mb-3 grid gap-2">
                    <label className="text-xs text-muted-foreground">
                      Split Method
                      <select
                        className={selectClassName({ size: 'sm', className: 'mt-1 w-full' })}
                        value={splitMethod}
                        onChange={(e) => setSplitMethod(e.target.value)}
                      >
                        <option value="equal">Equal</option>
                        <option value="exact">Exact</option>
                        <option value="percentage">Percentage</option>
                        <option value="shares">Shares</option>
                      </select>
                    </label>
                  </div>

                  <div className="space-y-2">
                    {participants.map((participant: any, index: number) => (
                      <div
                        key={participant.id || index}
                        className="flex items-center justify-between rounded-lg bg-muted/10 p-2"
                      >
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {participant.displayName}
                          </p>
                          <p className="text-xs text-muted-foreground">{participant.kind}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-foreground">
                            Owes: {formatLocale(Number(participant.owedAmount || 0), txnCurrency)}
                          </p>
                          <p className="text-xs text-success">
                            Paid: {formatLocale(Number(participant.paidAmount || 0), txnCurrency)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {participants.length > 0 && (
                    <Button
                      onClick={handleSaveParticipants}
                      disabled={updateTransaction.isPending}
                      variant="default"
                      className="mt-3 w-full"
                    >
                      {updateTransaction.isPending ? 'Saving...' : 'Save Changes'}
                    </Button>
                  )}
                </div>
              )}

              {/* Line Items / Expenses */}
              {transaction.lineItems && transaction.lineItems.length > 0 && (
                <div className="py-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-sm font-semibold text-foreground">
                        Expenses ({transaction.lineItems.length})
                      </h3>
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">
                      Total: {formatLocale(Number(transaction.amount), txnCurrency)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {transaction.lineItems.map((item: any, index: number) => {
                      const canSplit = onSplit && transaction.paidBy?.kind !== 'participant';
                      return (
                        <div
                          key={item.id || index}
                          onClick={canSplit ? () => onSplit!(transaction) : undefined}
                          role={canSplit ? 'button' : undefined}
                          className={`flex items-center justify-between rounded-lg bg-muted/10 px-3 py-2 ${
                            canSplit ? 'cursor-pointer transition hover:bg-muted/20' : ''
                          }`}
                          title={canSplit ? 'Split this expense' : undefined}
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium text-white"
                              style={{
                                backgroundColor:
                                  item.category?.color || 'hsl(var(--muted-foreground))',
                              }}
                            >
                              {item.category?.name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {item.description || item.category?.name || 'Expense'}
                              </p>
                              {item.category && (
                                <p className="text-xs text-muted-foreground">
                                  {item.category.name}
                                </p>
                              )}
                            </div>
                          </div>
                          <p className="text-sm font-medium text-foreground">
                            {formatLocale(Number(item.amount), txnCurrency)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Attachments */}
              {attachments.length > 0 && (
                <div className="py-4">
                  <div className="mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold text-foreground">Attachments</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {attachments.map((attachment: any) =>
                      (attachment.mimeType || '').startsWith('image/') ? (
                        <a
                          key={attachment.id || attachment.storageKey}
                          href={attachment.url || attachment.storageKey}
                          target="_blank"
                          rel="noreferrer"
                          className="block h-20 w-20 overflow-hidden rounded-lg border border-border transition hover:opacity-80"
                        >
                          <img
                            src={attachment.url || attachment.storageKey}
                            alt={attachment.originalFileName || attachment.fileName || 'Attachment'}
                            className="h-full w-full object-cover"
                          />
                        </a>
                      ) : (
                        <a
                          key={attachment.id || attachment.storageKey}
                          href={attachment.url || attachment.storageKey}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-lg bg-muted/10 px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted/20"
                        >
                          {attachment.originalFileName || attachment.fileName || 'Attachment'}
                        </a>
                      ),
                    )}
                  </div>
                </div>
              )}

              {/* Activity */}
              <div className="py-4">
                <div className="mb-3 flex items-center gap-2">
                  <Clock3 className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">Activity</h3>
                </div>
                <div className="space-y-2">
                  {activity.length > 0 ? (
                    activity.slice(0, 5).map((item: any) => (
                      <div key={item.id} className="rounded-lg bg-muted/10 px-3 py-2">
                        <p
                          className={`text-sm font-medium text-foreground ${item.description ? '' : 'capitalize'}`}
                        >
                          {item.description || String(item.action || '').replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No activity yet.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Actions footer */}
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-card p-4">
              <QuickMarkDropdown transaction={transaction} variant="button" />
              <ConfigDrivenActionMenu
                actions={getFilteredActions(TRANSACTION_DETAIL_ACTIONS, transaction, {
                  onEdit: true,
                  onLink: !!onLink,
                  onSplit: !!onSplit,
                  onDelete: !!onDelete,
                  onHistory: !!onHistory,
                  onUnmerge: !!onUnmerge,
                })}
                transaction={transaction}
                onAction={(actionId: string) => {
                  switch (actionId) {
                    case 'verify':
                      updateTransaction.mutate({
                        id: transaction.id,
                        data: {
                          reviewRequired: false,
                          status: 'confirmed',
                          version: transaction.version,
                        },
                      });
                      break;
                    case 'edit':
                      onEdit(transaction);
                      break;
                    case 'link':
                      onLink?.(transaction);
                      break;
                    case 'split':
                      onSplit?.(transaction);
                      break;
                    case 'ai_fill':
                      setAiFillFor(transaction.id);
                      break;
                    case 'history':
                      onHistory?.(transaction);
                      break;
                    case 'unmerge':
                      onUnmerge?.(transaction.id);
                      break;
                    case 'delete':
                      onDelete?.(transaction.id);
                      break;
                  }
                }}
                variant="button"
                className="contents"
              />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
