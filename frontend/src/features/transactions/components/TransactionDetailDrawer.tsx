import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  X,
  Receipt,
  Users,
  Clock3,
  FileText,
  ArrowRight,
  Sparkles,
  Calendar,
  CreditCard,
  Tag,
  Building,
  ExternalLink,
  Link2,
} from 'lucide-react';
import {
  sourceTypeIconMap,
  sourceTypeLabels,
  sourceTypeColors,
  getTransactionIcon,
} from '../utils/transactionIcons';
import { transactionsApi } from '@services/api';
import { useUpdateTransaction } from '../hooks/useTransactionMutations';
import { Button } from '@/components/ui/button';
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
}

export default function TransactionDetailDrawer({
  transaction,
  onClose,
  onEdit,
  onLink,
  onSplit,
}: TransactionDetailDrawerProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [splitMethod, setSplitMethod] = useState('equal');
  const [participants, setParticipants] = useState<any[]>([]);

  const updateTransaction = useUpdateTransaction();

  const generateAiNameMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.generateAiName(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Name generated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to generate a name');
    },
  });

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

  const amountColor = transaction?.type === 'income' ? 'text-success' : 'text-destructive';

  const participantNames: Record<string, string> = {};
  if (participants.length > 0) {
    participants.forEach((p: any) => {
      participantNames[p.id] = p.displayName || p.name || 'Unknown';
    });
  }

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

  if (!transaction) return null;

  const linkedType = transaction.sourceType;
  const linkedId = transaction.sourceId;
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
    <div className="fixed inset-0 z-50 flex justify-end bg-foreground/30">
      <button className="flex-1" aria-label="Close transaction detail" onClick={onClose} />

      <aside className="h-full w-full max-w-xl overflow-y-auto border-l border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 border-b border-border bg-card">
          <div className="flex items-start justify-between p-5">
            <div className="flex-1">
              {/* Transaction Type Badge */}
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide ${
                    transaction.type === 'income'
                      ? 'bg-success/10 text-success'
                      : 'bg-destructive/10 text-destructive'
                  }`}
                >
                  {transaction.type}
                </span>

                {transaction.scope && transaction.scope !== 'personal' && (
                  <span className="rounded-full bg-muted/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {transaction.scope}
                  </span>
                )}

                {transaction.status && transaction.status !== 'confirmed' && (
                  <span className="rounded-full bg-warning/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-warning">
                    {transaction.status}
                  </span>
                )}

                {/* Linked Entity Badge */}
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

              {/* Name */}
              {(() => {
                const TxnIcon = getTransactionIcon(transaction);
                const displayName = transaction.aiDisplayName || transaction.description;
                return (
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <TxnIcon className="h-4.5 w-4.5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-xl font-semibold text-foreground line-clamp-2">
                        {displayName}
                      </h2>
                      {transaction.aiDisplayName &&
                        transaction.aiDisplayName !== transaction.description && (
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {transaction.description}
                          </p>
                        )}
                      {!transaction.aiDisplayName && (
                        <Button
                          onClick={() => generateAiNameMutation.mutate(transaction.id)}
                          disabled={generateAiNameMutation.isPending}
                          variant="ghost"
                          size="sm"
                          className="mt-1 h-auto gap-1 px-0 text-xs text-muted-foreground hover:text-primary"
                        >
                          <Sparkles className="h-3 w-3" />
                          {generateAiNameMutation.isPending ? 'Generating…' : 'Generate a name'}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Amount */}
              <p className={`mt-2 pl-12 text-2xl font-bold ${amountColor}`}>
                {transaction.type === 'income' ? '+' : '-'}
                {transaction.currency || '$'} {Number(transaction.amount || 0).toFixed(2)}
              </p>
            </div>

            <Button onClick={onClose} variant="outline" size="icon">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-4 p-5">
          {/* Quick Info Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-xl bg-muted/5 p-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Date</p>
                <p className="text-sm font-medium text-foreground">
                  {new Date(transaction.date).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-muted/5 p-3">
              <CreditCard className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Payment</p>
                <p className="text-sm font-medium text-foreground">
                  {transaction.paymentMode || 'Not set'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-muted/5 p-3">
              <Tag className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Category</p>
                <p className="text-sm font-medium text-foreground">
                  {transaction.category?.name || 'Uncategorized'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-muted/5 p-3">
              {transaction.paidBy?.kind === 'participant' ? (
                <Users className="h-5 w-5 text-muted-foreground" />
              ) : (
                <Building className="h-5 w-5 text-muted-foreground" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">Paid by</p>
                <p className="truncate text-sm font-medium text-foreground">
                  {transaction.paidBy?.name || transaction.account?.name || 'Unknown'}
                </p>
                {transaction.paidBy?.kind === 'participant' &&
                  transaction.paidBy.participants?.length > 0 && (
                    <div className="mt-1 flex -space-x-1.5">
                      {transaction.paidBy.participants.slice(0, 5).map((p: any) => (
                        <div
                          key={p.memberId}
                          title={p.name}
                          className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-primary/20 text-[9px] font-medium text-primary"
                        >
                          {p.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          </div>

          {/* Linked Entity Section */}
          {isLinked && (
            <div className="rounded-xl border border-primary/20 bg-primary/10 p-4">
              <div className="flex items-center justify-between">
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
            <div className="rounded-xl border border-border p-4">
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
            <div className="rounded-xl border border-border p-4">
              {transaction.reviewNotes && (
                <div className="mb-2">
                  <p className="text-xs font-medium text-warning">Review Notes</p>
                  <p className="text-sm text-foreground">{transaction.reviewNotes}</p>
                </div>
              )}
              {transaction.notes && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Notes</p>
                  <p className="text-sm text-foreground">{transaction.notes}</p>
                </div>
              )}
            </div>
          )}

          {/* Collaboration */}
          {canManageCollaboration && (
            <div className="rounded-xl border border-border p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">
                    {collaboration.type === 'shared_expense' ? 'Shared Expense' : 'Lend/Borrow'}
                  </h3>
                </div>
                <span className="rounded-full bg-warning/10 px-2 py-1 text-xs font-medium text-warning">
                  Outstanding: {transaction.currency || '$'}
                  {Number(outstanding).toFixed(2)}
                </span>
              </div>

              <div className="mb-3 grid gap-2">
                <label className="text-xs text-muted-foreground">
                  Split Method
                  <select
                    className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-sm"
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
                    className="flex items-center justify-between rounded-lg bg-muted/5 p-2"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {participant.displayName}
                      </p>
                      <p className="text-xs text-muted-foreground">{participant.kind}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-foreground">
                        Owes: {transaction.currency || '$'}
                        {(participant.owedAmount || 0).toFixed(2)}
                      </p>
                      <p className="text-xs text-success">
                        Paid: {transaction.currency || '$'}
                        {(participant.paidAmount || 0).toFixed(2)}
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
            <div className="rounded-xl border border-border p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Expenses ({transaction.lineItems.length})
                  </h3>
                </div>
                <span className="text-sm font-medium text-muted-foreground">
                  Total: {transaction.currency || '$'}
                  {Number(transaction.amount).toFixed(2)}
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
                      className={`flex items-center justify-between rounded-lg bg-muted/5 px-3 py-2 ${
                        canSplit ? 'cursor-pointer transition hover:bg-muted/10' : ''
                      }`}
                      title={canSplit ? 'Split this expense' : undefined}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium text-white"
                          style={{ backgroundColor: item.category?.color || 'hsl(var(--muted-foreground))' }}
                        >
                          {item.category?.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {item.description || item.category?.name || 'Expense'}
                          </p>
                          {item.category && (
                            <p className="text-xs text-muted-foreground">{item.category.name}</p>
                          )}
                        </div>
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        {transaction.currency || '$'} {Number(item.amount).toFixed(2)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Attachments */}
          {attachments.length > 0 && (
            <div className="rounded-xl border border-border p-4">
              <div className="mb-3 flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Attachments</h3>
              </div>
              <div className="space-y-1">
                {attachments.map((attachment: any) => (
                  <a
                    key={attachment.id || attachment.storageKey}
                    href={attachment.url || attachment.storageKey}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-lg bg-muted/5 px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted/10"
                  >
                    {attachment.originalFileName || attachment.fileName || 'Attachment'}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="rounded-xl border border-border p-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">Actions</h3>
            <div className="grid grid-cols-2 gap-2">
              <ConfigDrivenActionMenu
                actions={getFilteredActions(TRANSACTION_DETAIL_ACTIONS, transaction, {
                  onEdit: true,
                  onLink: !!onLink,
                  onSplit: !!onSplit,
                })}
                transaction={transaction}
                onAction={(actionId: string) => {
                  switch (actionId) {
                    case 'edit':
                      onEdit(transaction);
                      break;
                    case 'link':
                      onLink?.(transaction);
                      break;
                    case 'split':
                      onSplit?.(transaction);
                      break;
                  }
                }}
                variant="button"
                layout="vertical"
              />
            </div>
          </div>

          {/* Activity */}
          <div className="rounded-xl border border-border p-4">
            <div className="mb-3 flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Activity</h3>
            </div>
            <div className="space-y-2">
              {activity.length > 0 ? (
                activity.slice(0, 5).map((item: any) => (
                  <div key={item.id} className="rounded-lg bg-muted/5 px-3 py-2">
                    <p className="text-sm font-medium text-foreground">
                      {item.description || item.action}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No activity yet.</p>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
