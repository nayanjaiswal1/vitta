import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Equal, Plus, Receipt, UserPlus, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { groupsApi, transactionsApi } from '@services/api';
import { useAuthStore } from '@/stores/authStore';
import { useCurrency } from '@/hooks/useCurrency';
import Modal from '@/components/ui/Modal';
import { Button } from '@/components/ui/button';

interface LineItem {
  id: string;
  description: string;
  amount: number | string;
}

interface SplitTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: {
    id: string;
    description: string;
    amount: number | string;
    currency?: string;
    lineItems?: LineItem[];
  } | null;
}

/** A participant candidate: either an existing group member (real id) or a not-yet-created contact. */
interface Participant {
  key: string; // real memberId (existing group) or "new:<index>" (new split)
  name: string;
  email?: string;
  phone?: string;
}

type SplitMode = 'existing' | 'new';

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Even split with the rounding remainder on the first key, so shares always sum exactly. */
function splitEqually(amount: number, keys: string[]): Record<string, number> {
  if (keys.length === 0) return {};
  const base = Math.floor((amount / keys.length) * 100) / 100;
  const remainder = round2(amount - base * keys.length);
  return Object.fromEntries(keys.map((key, i) => [key, i === 0 ? round2(base + remainder) : base]));
}

export function SplitTransactionModal({ isOpen, onClose, transaction }: SplitTransactionModalProps) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const { symbol, formatLocale } = useCurrency();

  const [mode, setMode] = useState<SplitMode>('new');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [newParticipants, setNewParticipants] = useState<Participant[]>([]);
  const [addPersonOpen, setAddPersonOpen] = useState(false);
  const [personName, setPersonName] = useState('');
  const [personEmail, setPersonEmail] = useState('');
  const [personPhone, setPersonPhone] = useState('');
  const [splitType, setSplitType] = useState<'equal' | 'itemized'>('equal');
  const [paidBy, setPaidBy] = useState<string>('');
  // itemized: lineItemId -> Set of participant keys
  const [allocations, setAllocations] = useState<Record<string, Set<string>>>({});

  const { data: groups } = useQuery({
    queryKey: ['groups'],
    queryFn: () => groupsApi.getAll(),
    enabled: isOpen,
  });

  const { data: selectedGroup } = useQuery({
    queryKey: ['group', selectedGroupId],
    queryFn: () => groupsApi.getOne(selectedGroupId),
    enabled: isOpen && mode === 'existing' && !!selectedGroupId,
  });

  useEffect(() => {
    if (!isOpen) {
      setMode('new');
      setSelectedGroupId('');
      setNewParticipants([]);
      setAddPersonOpen(false);
      setPersonName('');
      setPersonEmail('');
      setPersonPhone('');
      setSplitType('equal');
      setPaidBy('');
      setAllocations({});
    }
  }, [isOpen]);

  useEffect(() => {
    setPaidBy(currentUser?.id || '');
  }, [currentUser?.id, mode, selectedGroupId]);

  const amount = Number(transaction?.amount || 0);
  const lineItems = transaction?.lineItems || [];
  const currencySymbol = symbol ? symbol() : transaction?.currency || '$';

  // { key, name } for every participant in scope, "You" always included.
  const participants = useMemo(() => {
    const you: Participant = { key: currentUser?.id || 'self', name: 'You' };
    if (mode === 'existing') {
      const members = (selectedGroup as any)?.members || [];
      return members.map((m: any) => ({
        key: m.userId === currentUser?.id ? currentUser?.id : m.id,
        name:
          m.userId === currentUser?.id
            ? 'You'
            : m.displayName || m.externalName || [m.user?.firstName, m.user?.lastName].filter(Boolean).join(' ') || 'Member',
      }));
    }
    return [you, ...newParticipants];
  }, [mode, selectedGroup, newParticipants, currentUser?.id]);

  const handleAddPerson = () => {
    if (!personName.trim()) {
      toast.error('Enter a name');
      return;
    }
    setNewParticipants((prev) => [
      ...prev,
      {
        key: `new:${prev.length}`,
        name: personName.trim(),
        email: personEmail.trim() || undefined,
        phone: personPhone.trim() || undefined,
      },
    ]);
    setPersonName('');
    setPersonEmail('');
    setPersonPhone('');
    setAddPersonOpen(false);
  };

  const removeNewParticipant = (key: string) => {
    setNewParticipants((prev) =>
      prev.filter((p) => p.key !== key).map((p, i) => ({ ...p, key: `new:${i}` })),
    );
  };

  const toggleAllocation = (lineItemId: string, participantKey: string) => {
    setAllocations((prev) => {
      const next = new Set(prev[lineItemId] || []);
      if (next.has(participantKey)) next.delete(participantKey);
      else next.add(participantKey);
      return { ...prev, [lineItemId]: next };
    });
  };

  const equalSplits = useMemo(
    () => splitEqually(amount, participants.map((p) => p.key)),
    [amount, participants],
  );

  const itemizedTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    lineItems.forEach((item) => {
      const keys = Array.from(allocations[item.id] || []);
      const shares = splitEqually(Number(item.amount), keys);
      Object.entries(shares).forEach(([key, share]) => {
        totals[key] = round2((totals[key] || 0) + share);
      });
    });
    return totals;
  }, [allocations, lineItems]);

  const unallocatedItems = lineItems.filter((item) => !(allocations[item.id]?.size > 0));

  const splitMutation = useMutation({
    mutationFn: (payload: any) => transactionsApi.splitTransaction(transaction!.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success('Transaction split');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to split transaction');
    },
  });

  const canSubmit =
    !!transaction &&
    participants.length >= 2 &&
    !!paidBy &&
    (mode === 'existing' ? !!selectedGroupId : true) &&
    (splitType === 'equal' || unallocatedItems.length === 0);

  const handleSubmit = () => {
    if (!transaction) return;

    const base =
      mode === 'existing'
        ? { groupId: selectedGroupId }
        : {
            newGroup: {
              name: transaction.description || 'Split expense',
              participants: newParticipants.map((p) => ({
                displayName: p.name,
                email: p.email,
                phone: p.phone,
              })),
            },
          };

    if (splitType === 'equal') {
      splitMutation.mutate({
        ...base,
        paidByMemberId: paidBy,
        splitType: 'equal',
        splits: equalSplits,
      });
      return;
    }

    const allocationPayload = lineItems.map((item) => ({
      lineItemId: item.id,
      memberIds: Array.from(allocations[item.id] || []),
    }));

    splitMutation.mutate({
      ...base,
      paidByMemberId: paidBy,
      splitType: 'itemized',
      allocations: allocationPayload,
    });
  };

  if (!transaction) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Split transaction" size="2xl">
      <div className="space-y-5">
        <div className="rounded-lg bg-muted/5 p-3">
          <p className="text-sm font-medium text-foreground">{transaction.description}</p>
          <p className="text-lg font-semibold text-foreground">
            {formatLocale ? formatLocale(amount) : `${currencySymbol} ${amount.toFixed(2)}`}
          </p>
        </div>

        {/* Group / person source */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">Split with</label>
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            <Button
              type="button"
              onClick={() => setMode('new')}
              variant={mode === 'new' ? 'secondary' : 'ghost'}
              size="sm"
            >
              New person / group
            </Button>
            <Button
              type="button"
              onClick={() => setMode('existing')}
              variant={mode === 'existing' ? 'secondary' : 'ghost'}
              size="sm"
              disabled={!Array.isArray(groups) || groups.length === 0}
            >
              Existing group
            </Button>
          </div>

          {mode === 'existing' ? (
            <select
              className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
            >
              <option value="">Select a group…</option>
              {Array.isArray(groups) &&
                groups.map((group: any) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
            </select>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <span className="flex items-center gap-1.5 rounded-full border border-border bg-muted/5 px-3 py-1.5 text-sm">
                  You
                </span>
                {newParticipants.map((p) => (
                  <span
                    key={p.key}
                    className="flex items-center gap-1.5 rounded-full border border-border bg-muted/5 px-3 py-1.5 text-sm"
                  >
                    {p.name}
                    <button
                      type="button"
                      onClick={() => removeNewParticipant(p.key)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <Button
                  type="button"
                  onClick={() => setAddPersonOpen((v) => !v)}
                  variant="outline"
                  size="sm"
                  className="gap-1"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add person
                </Button>
              </div>

              {addPersonOpen && (
                <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border p-3">
                  <input
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    placeholder="Name"
                    autoFocus
                    className="min-w-[120px] flex-1 rounded-md border border-border px-2 py-1.5 text-sm"
                  />
                  <input
                    value={personEmail}
                    onChange={(e) => setPersonEmail(e.target.value)}
                    placeholder="Email (optional)"
                    className="min-w-[140px] flex-1 rounded-md border border-border px-2 py-1.5 text-sm"
                  />
                  <input
                    value={personPhone}
                    onChange={(e) => setPersonPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="min-w-[120px] flex-1 rounded-md border border-border px-2 py-1.5 text-sm"
                  />
                  <Button type="button" onClick={handleAddPerson} size="sm" className="gap-1">
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {participants.length >= 2 && (
          <>
            {/* Paid by */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Paid by</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {participants.map((p) => (
                  <Button
                    key={p.key}
                    type="button"
                    onClick={() => setPaidBy(p.key)}
                    variant="ghost"
                    className={`flex items-center gap-2 rounded-lg border p-2 h-auto text-left ${
                      paidBy === p.key ? 'border-primary bg-primary/5' : 'border-border bg-card'
                    }`}
                  >
                    <span className="truncate text-sm font-medium">{p.name}</span>
                    {paidBy === p.key && <Check className="ml-auto h-4 w-4 text-primary" />}
                  </Button>
                ))}
              </div>
            </div>

            {/* Split type */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Split method</label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                <Button
                  type="button"
                  onClick={() => setSplitType('equal')}
                  variant={splitType === 'equal' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="gap-1.5"
                >
                  <Equal className="h-4 w-4" />
                  Equal
                </Button>
                <Button
                  type="button"
                  onClick={() => setSplitType('itemized')}
                  variant={splitType === 'itemized' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="gap-1.5"
                  disabled={lineItems.length === 0}
                  title={lineItems.length === 0 ? 'This transaction has no line items' : undefined}
                >
                  <Receipt className="h-4 w-4" />
                  Itemized
                </Button>
              </div>
            </div>

            {splitType === 'equal' ? (
              <div className="space-y-1.5 rounded-lg border border-border p-3">
                {participants.map((p) => (
                  <div key={p.key} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{p.name}</span>
                    <span className="font-medium text-foreground">
                      {currencySymbol} {(equalSplits[p.key] || 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/5">
                        <th className="p-2 text-left font-medium text-muted-foreground">Item</th>
                        {participants.map((p) => (
                          <th key={p.key} className="p-2 text-center font-medium text-muted-foreground">
                            {p.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((item) => (
                        <tr key={item.id} className="border-b border-border last:border-0">
                          <td className="p-2">
                            <p className="font-medium text-foreground">{item.description}</p>
                            <p className="text-xs text-muted-foreground">
                              {currencySymbol} {Number(item.amount).toFixed(2)}
                            </p>
                          </td>
                          {participants.map((p) => (
                            <td key={p.key} className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => toggleAllocation(item.id, p.key)}
                                className={`h-6 w-6 rounded border-2 ${
                                  allocations[item.id]?.has(p.key)
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border'
                                }`}
                              >
                                {allocations[item.id]?.has(p.key) && (
                                  <Check className="mx-auto h-3.5 w-3.5" />
                                )}
                              </button>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {unallocatedItems.length > 0 && (
                  <p className="text-xs text-warning">
                    Not yet assigned: {unallocatedItems.map((i) => i.description).join(', ')}
                  </p>
                )}

                <div className="space-y-1.5 rounded-lg border border-border p-3">
                  {participants.map((p) => (
                    <div key={p.key} className="flex items-center justify-between text-sm">
                      <span className="text-foreground">{p.name}</span>
                      <span className="font-medium text-foreground">
                        {currencySymbol} {(itemizedTotals[p.key] || 0).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="flex gap-3 pt-2">
          <Button type="button" onClick={onClose} variant="outline" className="flex-1">
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit || splitMutation.isPending}
            className="flex-1"
          >
            {splitMutation.isPending ? 'Splitting…' : 'Split'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
