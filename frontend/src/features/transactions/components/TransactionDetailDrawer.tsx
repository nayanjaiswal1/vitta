import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Receipt,
  Users,
  Clock3,
  FileText,
  CheckCircle2,
  ArrowRight,
  DollarSign,
  Link2,
  TrendingUp,
  Repeat,
  Calendar,
  CreditCard,
  Tag,
  Building,
  Edit,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { transactionsApi } from '@/services/api';
import { sourceTypeIconMap, sourceTypeLabels, sourceTypeColors } from '../utils/transactionIcons';

interface TransactionDetailDrawerProps {
  transaction: any;
  open: boolean;
  onClose: () => void;
  onEdit: (transaction: any) => void;
  onLink?: (transaction: any) => void;
}

export default function TransactionDetailDrawer({
  transaction,
  open,
  onClose,
  onEdit,
  onLink,
}: TransactionDetailDrawerProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [splitMethod, setSplitMethod] = useState('equal');
  const [participants, setParticipants] = useState<any[]>([]);
  const [settlementNote, setSettlementNote] = useState('');

  useEffect(() => {
    if (!transaction) {
      return;
    }

    setSplitMethod(transaction.collaboration?.splitMethod || 'equal');
    setParticipants(transaction.collaboration?.participants || []);
    setSettlementNote(transaction.reviewNotes || '');
  }, [transaction]);

  const updateMutation = useMutation({
    mutationFn: (payload: any) => transactionsApi.update(transaction.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transaction-drawer', transaction.id] });
      toast.success('Transaction updated');
    },
    onError: () => {
      toast.error('Failed to update transaction');
    },
  });

  const settlementMutation = useMutation({
    mutationFn: (payload: any) => transactionsApi.recordSettlement(transaction.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Settlement recorded');
    },
    onError: () => {
      toast.error('Failed to record settlement');
    },
  });

  const attachments = transaction?.attachments || [];
  const activity = transaction?.activity || [];
  const collaboration = transaction?.collaboration;
  const canManageCollaboration = collaboration && collaboration.type;
  const outstanding = collaboration?.outstanding || 0;

  const amountColor = transaction?.type === 'income' ? 'text-green-600' : 'text-red-600';

  const allocationLabel =
    splitMethod === 'percentage'
      ? '%'
      : splitMethod === 'shares'
        ? 'Shares'
        : splitMethod === 'exact'
          ? 'Amount'
          : 'Amount';

  const participantNames: Record<string, string> = {};
  if (participants.length > 0) {
    participants.forEach((p: any) => {
      participantNames[p.id] = p.displayName || p.name || 'Unknown';
    });
  }

  const handleParticipantChange = (index: number, field: string, value: any) => {
    const updated = [...participants];
    updated[index] = { ...updated[index], [field]: value };
    setParticipants(updated);
  };

  const handleSaveParticipants = () => {
    updateMutation.mutate({
      collaboration: {
        type: collaboration.type,
        splitMethod,
        participants,
      },
    });
  };

  const handleRecordSuggestedSettlement = (suggestion: any) => {
    settlementMutation.mutate({
      ...suggestion,
      note: `Suggested settlement for ${transaction.description}`,
      recordedAt: new Date().toISOString(),
    });
  };

  if (!transaction) return null;

  const linkedType = transaction.sourceType;
  const linkedId = transaction.sourceId;
  const isLinked = linkedType && linkedType !== 'manual' && linkedId;

  const LinkedIcon = sourceTypeIconMap[linkedType];
  const linkedLabel = sourceTypeLabels[linkedType] || 'Linked';
  const linkedColorClass = sourceTypeColors[linkedType] || 'bg-gray-100 text-gray-700';

  const handleNavigateToSource = () => {
    if (!isLinked) return;

    const routes: Record<string, string> = {
      investment: `/investments/${linkedId}`,
      shared_expense: `/groups/expenses/${linkedId}`,
      lend_borrow: `/lend-borrow/${linkedId}`,
      group: `/groups/${linkedId}`,
      recurring: `/transactions/${linkedId}/recurring`,
    };

    const route = routes[linkedType];
    if (route) {
      navigate(route);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30">
      <button className="flex-1" aria-label="Close transaction detail" onClick={onClose} />

      <aside className="h-full w-full max-w-xl overflow-y-auto border-l border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-white">
          <div className="flex items-start justify-between p-5">
            <div className="flex-1">
              {/* Transaction Type Badge */}
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide ${
                    transaction.type === 'income'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {transaction.type}
                </span>

                {transaction.scope && transaction.scope !== 'personal' && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-wide text-slate-700">
                    {transaction.scope}
                  </span>
                )}

                {transaction.status && transaction.status !== 'confirmed' && (
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium uppercase tracking-wide text-amber-700">
                    {transaction.status}
                  </span>
                )}

                {/* Linked Entity Badge */}
                {isLinked && (
                  <button
                    onClick={handleNavigateToSource}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide transition hover:opacity-80 ${linkedColorClass}`}
                  >
                    <Link2 className="h-3 w-3" />
                    {linkedLabel}
                    <ExternalLink className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Description */}
              <h2 className="text-xl font-semibold text-slate-900 line-clamp-2">
                {transaction.description}
              </h2>

              {/* Amount */}
              <p className={`mt-2 text-2xl font-bold ${amountColor}`}>
                {transaction.type === 'income' ? '+' : '-'}
                {transaction.currency || '$'} {Number(transaction.amount || 0).toFixed(2)}
              </p>
            </div>

            <button
              onClick={onClose}
              className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-4 p-5">
          {/* Quick Info Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <Calendar className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Date</p>
                <p className="text-sm font-medium text-slate-900">
                  {new Date(transaction.date).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <CreditCard className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Payment</p>
                <p className="text-sm font-medium text-slate-900">
                  {transaction.paymentMode || 'Not set'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <Tag className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Category</p>
                <p className="text-sm font-medium text-slate-900">
                  {transaction.category?.name || 'Uncategorized'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <Building className="h-5 w-5 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Account</p>
                <p className="text-sm font-medium text-slate-900">
                  {transaction.account?.name || 'Unknown'}
                </p>
              </div>
            </div>
          </div>

          {/* Linked Entity Section */}
          {isLinked && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                    {LinkedIcon && <LinkedIcon className="h-5 w-5 text-blue-600" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{linkedLabel}</p>
                    <p className="text-xs text-slate-500">Click to view details</p>
                  </div>
                </div>
                <button
                  onClick={handleNavigateToSource}
                  className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  View
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Document Summary */}
          {transaction.documentSummary && (
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center gap-2">
                <Receipt className="h-4 w-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">Document</h3>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Merchant</p>
                  <p className="font-medium text-slate-900">
                    {transaction.documentSummary.merchantName || 'Not detected'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Invoice #</p>
                  <p className="font-medium text-slate-900">
                    {transaction.documentSummary.invoiceNumber || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          {(transaction.notes || transaction.reviewNotes) && (
            <div className="rounded-xl border border-slate-200 p-4">
              {transaction.reviewNotes && (
                <div className="mb-2">
                  <p className="text-xs font-medium text-amber-600">Review Notes</p>
                  <p className="text-sm text-slate-800">{transaction.reviewNotes}</p>
                </div>
              )}
              {transaction.notes && (
                <div>
                  <p className="text-xs font-medium text-slate-500">Notes</p>
                  <p className="text-sm text-slate-800">{transaction.notes}</p>
                </div>
              )}
            </div>
          )}

          {/* Collaboration */}
          {canManageCollaboration && (
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    {collaboration.type === 'shared_expense' ? 'Shared Expense' : 'Lend/Borrow'}
                  </h3>
                </div>
                <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                  Outstanding: {transaction.currency || '$'}
                  {Number(outstanding).toFixed(2)}
                </span>
              </div>

              <div className="mb-3 grid gap-2">
                <label className="text-xs text-slate-500">
                  Split Method
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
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
                    className="flex items-center justify-between rounded-lg bg-slate-50 p-2"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {participant.displayName}
                      </p>
                      <p className="text-xs text-slate-500">{participant.kind}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-900">
                        Owes: {transaction.currency || '$'}
                        {(participant.owedAmount || 0).toFixed(2)}
                      </p>
                      <p className="text-xs text-green-600">
                        Paid: {transaction.currency || '$'}
                        {(participant.paidAmount || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {participants.length > 0 && (
                <button
                  onClick={handleSaveParticipants}
                  disabled={updateMutation.isPending}
                  className="mt-3 w-full rounded-lg bg-slate-900 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              )}
            </div>
          )}

          {/* Line Items / Expenses */}
          {transaction.lineItems && transaction.lineItems.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Expenses ({transaction.lineItems.length})
                  </h3>
                </div>
                <span className="text-sm font-medium text-slate-700">
                  Total: {transaction.currency || '$'}
                  {Number(transaction.amount).toFixed(2)}
                </span>
              </div>
              <div className="space-y-2">
                {transaction.lineItems.map((item: any, index: number) => (
                  <div
                    key={item.id || index}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium text-white"
                        style={{ backgroundColor: item.category?.color || '#6b7280' }}
                      >
                        {item.category?.name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {item.description || item.category?.name || 'Expense'}
                        </p>
                        {item.category && (
                          <p className="text-xs text-slate-500">{item.category.name}</p>
                        )}
                      </div>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {transaction.currency || '$'} {Number(item.amount).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Attachments */}
          {attachments.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">Attachments</h3>
              </div>
              <div className="space-y-1">
                {attachments.map((attachment: any) => (
                  <a
                    key={attachment.id || attachment.storageKey}
                    href={attachment.url || attachment.storageKey}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
                  >
                    {attachment.originalFileName || attachment.fileName || 'Attachment'}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Actions</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onEdit(transaction)}
                className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Edit className="h-4 w-4" />
                Edit
              </button>

              {onLink && (
                <button
                  onClick={() => onLink(transaction)}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <Link2 className="h-4 w-4" />
                  Link
                </button>
              )}

              {!isLinked && (
                <>
                  <button
                    onClick={() =>
                      navigate(`/groups/expenses/new?fromTransaction=${transaction.id}`)
                    }
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Users className="h-4 w-4" />
                    Group
                  </button>
                  <button
                    onClick={() => navigate(`/lend-borrow/new?fromTransaction=${transaction.id}`)}
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <DollarSign className="h-4 w-4" />
                    Lend/Borrow
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Activity */}
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="mb-3 flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-900">Activity</h3>
            </div>
            <div className="space-y-2">
              {activity.length > 0 ? (
                activity.slice(0, 5).map((item: any) => (
                  <div key={item.id} className="rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-sm font-medium text-slate-900">
                      {item.description || item.action}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No activity yet.</p>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
