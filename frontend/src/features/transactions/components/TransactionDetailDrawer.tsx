import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Receipt, Users, Clock3, FileText, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { transactionsApi } from '@/services/api';

interface TransactionDetailDrawerProps {
  transaction: any;
  open: boolean;
  onClose: () => void;
  onEdit: (transaction: any) => void;
}

export default function TransactionDetailDrawer({
  transaction,
  open,
  onClose,
  onEdit,
}: TransactionDetailDrawerProps) {
  const queryClient = useQueryClient();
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
      toast.success('Transaction collaboration updated');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update collaboration');
    },
  });

  if (!open || !transaction) {
    return null;
  }

  const amountColor = transaction.type === 'income' ? 'text-emerald-600' : 'text-rose-600';
  const attachments = transaction.attachments || [];
  const activity = transaction.activity || [];
  const outstanding =
    participants.reduce(
      (sum, participant) => sum + Math.max(0, Number(participant.owedAmount || 0)),
      0,
    ) ||
    transaction.collaboration?.totals?.outstanding ||
    0;
  const canManageCollaboration = ['shared', 'group', 'family', 'lend', 'borrow'].includes(
    transaction.scope,
  );

  const handleParticipantChange = (
    index: number,
    field: 'owedAmount' | 'paidAmount',
    value: string,
  ) => {
    const numericValue = Number(value || 0);
    setParticipants((current) =>
      current.map((participant, participantIndex) =>
        participantIndex === index ? { ...participant, [field]: numericValue } : participant,
      ),
    );
  };

  const handleSaveCollaboration = () => {
    const totalOutstanding = participants.reduce(
      (sum, participant) => sum + Math.max(0, Number(participant.owedAmount || 0)),
      0,
    );

    updateMutation.mutate({
      version: transaction.version,
      metadata: {
        ...transaction.metadata,
        collaboration: {
          ...(transaction.collaboration || {}),
          contextType: transaction.scope,
          splitMethod,
          participants,
          totals: {
            ...(transaction.collaboration?.totals || {}),
            outstanding: totalOutstanding,
            owed: totalOutstanding,
            paid: participants.reduce(
              (sum, participant) => sum + Number(participant.paidAmount || 0),
              0,
            ),
          },
        },
      },
      reviewNotes: settlementNote || transaction.reviewNotes || undefined,
    });
  };

  const handleMarkSettled = () => {
    updateMutation.mutate({
      version: transaction.version,
      status: 'settled',
      reviewRequired: false,
      reviewNotes: settlementNote || 'Settled from transaction detail drawer',
      metadata: {
        ...transaction.metadata,
        collaboration: {
          ...(transaction.collaboration || {}),
          contextType: transaction.scope,
          splitMethod,
          participants: participants.map((participant) => ({
            ...participant,
            owedAmount: 0,
            netBalance: 0,
          })),
          totals: {
            ...(transaction.collaboration?.totals || {}),
            outstanding: 0,
            owed: 0,
          },
        },
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35">
      <button className="flex-1" aria-label="Close transaction detail" onClick={onClose} />
      <aside className="h-full w-full max-w-2xl overflow-y-auto border-l border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-wide text-slate-700">
                {transaction.scope || 'personal'}
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium uppercase tracking-wide text-amber-700">
                {transaction.status || 'confirmed'}
              </span>
              {transaction.reviewRequired ? (
                <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium uppercase tracking-wide text-rose-700">
                  pending review
                </span>
              ) : null}
            </div>
            <h2 className="text-2xl font-semibold text-slate-900">{transaction.description}</h2>
            <p className={`mt-2 text-3xl font-semibold ${amountColor}`}>
              {transaction.currency || 'USD'} {Number(transaction.amount).toFixed(2)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 px-6 py-6">
          <section className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Date</p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {new Date(transaction.date).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Payment Mode</p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {transaction.paymentMode || 'Not set'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Category</p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {transaction.category?.name || 'Uncategorized'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Account</p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {transaction.account?.name || 'Unknown'}
              </p>
            </div>
            {transaction.reviewNotes ? (
              <div className="sm:col-span-2">
                <p className="text-xs uppercase tracking-wide text-slate-500">Review Notes</p>
                <p className="mt-1 text-sm text-slate-800">{transaction.reviewNotes}</p>
              </div>
            ) : null}
            {transaction.notes ? (
              <div className="sm:col-span-2">
                <p className="text-xs uppercase tracking-wide text-slate-500">Notes</p>
                <p className="mt-1 text-sm text-slate-800">{transaction.notes}</p>
              </div>
            ) : null}
          </section>

          {transaction.documentSummary ? (
            <section className="rounded-2xl border border-slate-200 p-5">
              <div className="mb-4 flex items-center gap-2">
                <Receipt className="h-4 w-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">Document Summary</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Merchant</p>
                  <p className="mt-1 text-sm text-slate-900">
                    {transaction.documentSummary.merchantName || 'Not detected'}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Provider</p>
                  <p className="mt-1 text-sm text-slate-900">
                    {transaction.documentSummary.provider || 'Unknown'}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Invoice Number</p>
                  <p className="mt-1 text-sm text-slate-900">
                    {transaction.documentSummary.invoiceNumber || 'Not detected'}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Confidence</p>
                  <p className="mt-1 text-sm text-slate-900">
                    {transaction.documentSummary.confidence ?? 'Unknown'}
                  </p>
                </div>
              </div>
            </section>
          ) : null}

          {canManageCollaboration ? (
            <section className="rounded-2xl border border-slate-200 p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-slate-900">Collaboration</h3>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  Outstanding {Number(outstanding).toFixed(2)}
                </span>
              </div>

              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <label className="text-sm text-slate-700">
                  <span className="mb-1 block text-xs uppercase tracking-wide text-slate-500">
                    Split Method
                  </span>
                  <select
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    value={splitMethod}
                    onChange={(event) => setSplitMethod(event.target.value)}
                  >
                    <option value="equal">Equal</option>
                    <option value="exact">Exact</option>
                    <option value="percentage">Percentage</option>
                    <option value="shares">Shares</option>
                  </select>
                </label>
                <label className="text-sm text-slate-700">
                  <span className="mb-1 block text-xs uppercase tracking-wide text-slate-500">
                    Settlement Note
                  </span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    value={settlementNote}
                    onChange={(event) => setSettlementNote(event.target.value)}
                    placeholder="Add a review or settlement note"
                  />
                </label>
              </div>

              <div className="space-y-3">
                {participants.length > 0 ? (
                  participants.map((participant, index) => (
                    <div
                      key={participant.id || index}
                      className="grid gap-3 rounded-xl bg-slate-50 px-4 py-3 sm:grid-cols-[1.2fr_1fr_1fr]"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {participant.displayName}
                        </p>
                        <p className="text-xs text-slate-500">{participant.kind}</p>
                      </div>
                      <label className="text-xs text-slate-500">
                        Owed
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                          value={participant.owedAmount ?? 0}
                          onChange={(event) =>
                            handleParticipantChange(index, 'owedAmount', event.target.value)
                          }
                        />
                      </label>
                      <label className="text-xs text-slate-500">
                        Paid
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                          value={participant.paidAmount ?? 0}
                          onChange={(event) =>
                            handleParticipantChange(index, 'paidAmount', event.target.value)
                          }
                        />
                      </label>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">
                    No participants yet. This transaction can still be converted into a
                    collaborative item.
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  onClick={handleSaveCollaboration}
                  disabled={updateMutation.isPending}
                  className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  Save Split And Balances
                </button>
                <button
                  onClick={handleMarkSettled}
                  disabled={updateMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Settled
                </button>
              </div>
            </section>
          ) : null}

          {attachments.length > 0 ? (
            <section className="rounded-2xl border border-slate-200 p-5">
              <div className="mb-4 flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">Attachments</h3>
              </div>
              <div className="space-y-2">
                {attachments.map((attachment: any) => {
                  const label =
                    attachment.originalFileName || attachment.fileName || attachment.storageKey;
                  const href = attachment.url || attachment.storageKey;

                  return (
                    <a
                      key={attachment.id || attachment.storageKey}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-800 transition hover:bg-slate-100"
                    >
                      {label}
                    </a>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section className="rounded-2xl border border-slate-200 p-5">
            <div className="mb-4 flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-900">Activity</h3>
            </div>
            <div className="space-y-3">
              {activity.length > 0 ? (
                activity.map((item: any) => (
                  <div key={item.id} className="rounded-xl bg-slate-50 px-4 py-3">
                    <p className="text-sm font-medium text-slate-900">
                      {item.description || item.action}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No activity yet.</p>
              )}
            </div>
          </section>

          <div className="flex gap-3 pb-4">
            <button
              onClick={() => onEdit(transaction)}
              className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Edit Transaction
            </button>
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
