import { invalidateTransactionData } from '@config/queryClient';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Equal, Receipt, X } from 'lucide-react';
import { toast } from 'sonner';
import { groupsApi, transactionsApi } from '@services/api';
import { useAuthStore } from '@/stores/authStore';
import { useCurrency } from '@/hooks/useCurrency';
import Modal from '@/components/ui/Modal';
import {
  Button,
  selectClassName,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/design-system';
import { AddParticipantForm } from './AddParticipantForm';
import { memberDisplayName, round2, splitEqually } from '../utils/splitMath';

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
    type?: string;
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

export function SplitTransactionModal({
  isOpen,
  onClose,
  transaction,
}: SplitTransactionModalProps) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const { symbol, formatLocale } = useCurrency();

  const [mode, setMode] = useState<SplitMode>('new');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [newParticipants, setNewParticipants] = useState<Participant[]>([]);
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
      setSplitType('equal');
      setPaidBy('');
      setWithKey('');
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
        name: m.userId === currentUser?.id ? 'You' : memberDisplayName(m),
      }));
    }
    return [you, ...newParticipants];
  }, [mode, selectedGroup, newParticipants, currentUser?.id]);

  // Money lent to / received from one person: not a shared bill, so no payer or shares to pick.
  const isSettlement = transaction?.type === 'settlement';
  const [withKey, setWithKey] = useState('');
  const others = participants.filter((p) => p.key !== currentUser?.id);
  const settlementWith = mode === 'new' ? others[0]?.key : withKey;

  const handleAddPerson = (person: { name: string; email?: string; phone?: string }) => {
    setNewParticipants((prev) => [...prev, { key: `new:${prev.length}`, ...person }]);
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
    () =>
      splitEqually(
        amount,
        participants.map((p) => p.key),
      ),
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
      invalidateTransactionData(queryClient);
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
    Number.isFinite(amount) &&
    amount !== 0 &&
    participants.length >= 2 &&
    (mode === 'existing' ? !!selectedGroupId : true) &&
    (isSettlement
      ? !!settlementWith && (mode === 'existing' || newParticipants.length === 1)
      : !!paidBy && (splitType === 'equal' || unallocatedItems.length === 0));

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

    if (isSettlement) {
      splitMutation.mutate({ ...base, splitType: 'equal', withMemberId: settlementWith });
      return;
    }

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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isSettlement ? 'Link to person' : 'Split transaction'}
      size="2xl"
    >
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
              aria-label="Split with"
              className={selectClassName({ className: 'w-full' })}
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
                <AddParticipantForm onAdd={handleAddPerson} />
              </div>
            </div>
          )}
        </div>

        {isSettlement && participants.length >= 2 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              {amount < 0 ? 'Received from' : 'Lent / paid to'}
            </label>
            {mode === 'new' ? (
              <p className="text-sm text-foreground">{others[0]?.name}</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {others.map((p) => (
                  <Button
                    key={p.key}
                    type="button"
                    onClick={() => setWithKey(p.key)}
                    variant="ghost"
                    className={`h-auto rounded-lg border p-2 ${
                      withKey === p.key ? 'border-primary bg-primary/5' : 'border-border bg-card'
                    }`}
                  >
                    {p.name}
                  </Button>
                ))}
              </div>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Not counted as spending or income. It is added to your balance with them, so when they
              pay it back the balance returns to zero.
            </p>
          </div>
        )}

        {!isSettlement && participants.length >= 2 && (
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
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Split method
              </label>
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
                  <Table compact className="w-full text-sm">
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/5">
                        <TableHead className="p-2 text-left font-medium text-muted-foreground">
                          Item
                        </TableHead>
                        {participants.map((p) => (
                          <TableHead
                            key={p.key}
                            className="p-2 text-center font-medium text-muted-foreground"
                          >
                            {p.name}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lineItems.map((item) => (
                        <TableRow key={item.id} className="border-b border-border last:border-0">
                          <TableCell className="p-2">
                            <p className="font-medium text-foreground">{item.description}</p>
                            <p className="text-xs text-muted-foreground">
                              {currencySymbol} {Number(item.amount).toFixed(2)}
                            </p>
                          </TableCell>
                          {participants.map((p) => (
                            <TableCell key={p.key} className="p-2 text-center">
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
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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
            {splitMutation.isPending ? 'Saving…' : isSettlement ? 'Save' : 'Split'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
