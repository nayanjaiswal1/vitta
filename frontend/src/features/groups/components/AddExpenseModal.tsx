import { useState, useMemo, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import {
  DollarSign,
  Users,
  Check,
  Percent,
  Hash,
  Equal,
  Calculator,
  Calendar,
  X,
} from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import Modal from '@components/ui/Modal';
import { toast } from 'react-hot-toast';

interface Member {
  id: string;
  userId?: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  isExternalContact?: boolean;
  externalName?: string;
}

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  members: Member[];
  currentUserId?: string;
}

type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

interface ParticipantSplit {
  memberId: string;
  amount: number;
  percentage: number;
  shares: number;
  isParticipating: boolean;
}

export function AddExpenseModal({
  isOpen,
  onClose,
  groupId,
  members,
  currentUserId,
}: AddExpenseModalProps) {
  const queryClient = useQueryClient();
  const { symbol, formatLocale } = useCurrency();

  // Form state
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [paidBy, setPaidBy] = useState('');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [participantSplits, setParticipantSplits] = useState<ParticipantSplit[]>([]);

  // Initialize participant splits when members change
  useEffect(() => {
    if (members.length > 0) {
      const currentMember = members.find(
        (m) => m.userId === currentUserId || m.user?.id === currentUserId,
      );
      if (currentMember && !paidBy) {
        setPaidBy(currentMember.userId || currentMember.id);
      }

      setParticipantSplits(
        members.map((member) => ({
          memberId: member.userId || member.id,
          amount: 0,
          percentage: 100 / members.length,
          shares: 1,
          isParticipating: true,
        })),
      );
    }
  }, [members, currentUserId, paidBy]);

  // Calculate splits based on type
  const calculateSplits = useMemo(() => {
    const amountNum = parseFloat(amount) || 0;
    const participating = participantSplits.filter((p) => p.isParticipating);

    if (participating.length === 0 || amountNum === 0) {
      return participantSplits;
    }

    switch (splitType) {
      case 'equal': {
        const perPerson = amountNum / participating.length;
        return participantSplits.map((p) => ({
          ...p,
          amount: p.isParticipating ? perPerson : 0,
        }));
      }
      case 'percentage': {
        return participantSplits.map((p) => ({
          ...p,
          amount: p.isParticipating ? (amountNum * p.percentage) / 100 : 0,
        }));
      }
      case 'shares': {
        const totalShares = participating.reduce((sum, p) => sum + p.shares, 0);
        return participantSplits.map((p) => ({
          ...p,
          amount: p.isParticipating ? (amountNum * p.shares) / totalShares : 0,
        }));
      }
      case 'exact':
      default:
        return participantSplits;
    }
  }, [amount, splitType, participantSplits]);

  // Validation
  const totalSplitAmount = useMemo(() => {
    return calculateSplits.reduce((sum, p) => sum + (p.isParticipating ? p.amount : 0), 0);
  }, [calculateSplits]);

  const isValid = useMemo(() => {
    const amountNum = parseFloat(amount) || 0;
    const diff = Math.abs(totalSplitAmount - amountNum);
    return (
      description.trim() &&
      amountNum > 0 &&
      paidBy &&
      participantSplits.some((p) => p.isParticipating) &&
      diff < 0.01
    );
  }, [description, amount, paidBy, participantSplits, totalSplitAmount]);

  const addExpenseMutation = useMutation({
    mutationFn: (data: any) => groupsApi.createExpense(groupId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      queryClient.invalidateQueries({ queryKey: ['group-expenses', groupId] });
      queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
      toast.success('Expense added successfully');
      handleClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add expense');
    },
  });

  const handleClose = () => {
    setDescription('');
    setAmount('');
    setDate(new Date().toISOString().split('T')[0]);
    setPaidBy('');
    setSplitType('equal');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const splits: Record<string, number> = {};
    calculateSplits.forEach((p) => {
      if (p.isParticipating && p.amount > 0) {
        splits[p.memberId] = p.amount;
      }
    });

    addExpenseMutation.mutate({
      description,
      amount: parseFloat(amount),
      date,
      paidBy,
      splitType: splitType === 'equal' ? 'equal' : 'custom',
      splits,
    });
  };

  const toggleParticipant = (memberId: string) => {
    setParticipantSplits((prev) =>
      prev.map((p) =>
        p.memberId === memberId ? { ...p, isParticipating: !p.isParticipating } : p,
      ),
    );
  };

  const updateParticipantValue = (
    memberId: string,
    field: 'amount' | 'percentage' | 'shares',
    value: number,
  ) => {
    setParticipantSplits((prev) =>
      prev.map((p) => (p.memberId === memberId ? { ...p, [field]: value } : p)),
    );
  };

  const getMemberName = (member: Member) => {
    if (member.isExternalContact) {
      return member.externalName || 'External Contact';
    }
    return member.user ? `${member.user.firstName} ${member.user.lastName}` : 'Unknown';
  };

  const getMemberById = (memberId: string) => {
    return members.find((m) => (m.userId || m.id) === memberId);
  };

  // Amount presets
  const presets = [10, 20, 50, 100, 200, 500];

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Expense" size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Description */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Dinner, Groceries, Rent..."
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoFocus
          />
        </div>

        {/* Amount */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Amount</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 text-xl font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(preset.toString())}
                className="rounded-lg border border-gray-300 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {symbol()}
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Date */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Date</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Who Paid */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Paid by</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {members.map((member) => {
              const memberId = member.userId || member.id;
              const isSelected = paidBy === memberId;
              return (
                <button
                  key={memberId}
                  type="button"
                  onClick={() => setPaidBy(memberId)}
                  className={`flex items-center gap-2 rounded-lg border p-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50 text-blue-900'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      isSelected ? 'bg-blue-200' : 'bg-gray-200'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                  </div>
                  <span className="truncate text-sm font-medium">{getMemberName(member)}</span>
                  {isSelected && <Check className="ml-auto h-4 w-4 text-blue-600" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Split Type Tabs */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Split method</label>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-gray-100 p-1">
            {[
              { type: 'equal' as SplitType, icon: Equal, label: 'Equal' },
              { type: 'exact' as SplitType, icon: Hash, label: 'Exact' },
              { type: 'percentage' as SplitType, icon: Percent, label: '%' },
              { type: 'shares' as SplitType, icon: Calculator, label: 'Shares' },
            ].map(({ type, icon: Icon, label }) => (
              <button
                key={type}
                type="button"
                onClick={() => setSplitType(type)}
                className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  splitType === type
                    ? 'bg-white text-gray-900 shadow'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Participants */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">Split between</label>
            <span className="text-xs text-gray-500">
              {participantSplits.filter((p) => p.isParticipating).length} of {members.length}{' '}
              selected
            </span>
          </div>

          <div className="space-y-2 rounded-lg border border-gray-200 p-2">
            {members.map((member) => {
              const memberId = member.userId || member.id;
              const split = calculateSplits.find((p) => p.memberId === memberId);
              const participantData = participantSplits.find((p) => p.memberId === memberId);

              if (!split || !participantData) return null;

              return (
                <div
                  key={memberId}
                  className={`flex items-center gap-3 rounded-lg p-2.5 transition-colors ${
                    split.isParticipating ? 'bg-gray-50' : 'opacity-50'
                  }`}
                >
                  {/* Checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleParticipant(memberId)}
                    className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors ${
                      split.isParticipating
                        ? 'border-blue-500 bg-blue-500 text-white'
                        : 'border-gray-300 bg-white'
                    }`}
                  >
                    {split.isParticipating && <Check className="h-4 w-4" />}
                  </button>

                  {/* Name */}
                  <span className="flex-1 text-sm font-medium text-gray-900">
                    {getMemberName(member)}
                  </span>

                  {/* Input based on split type */}
                  {split.isParticipating && splitType !== 'equal' && (
                    <div className="flex items-center gap-2">
                      {splitType === 'exact' && (
                        <div className="relative w-24">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                            {symbol()}
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={participantData.amount || ''}
                            onChange={(e) =>
                              updateParticipantValue(
                                memberId,
                                'amount',
                                parseFloat(e.target.value) || 0,
                              )
                            }
                            className="w-full rounded-md border border-gray-300 py-1.5 pl-6 pr-2 text-right text-sm focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                      )}
                      {splitType === 'percentage' && (
                        <div className="relative w-20">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={participantData.percentage || ''}
                            onChange={(e) =>
                              updateParticipantValue(
                                memberId,
                                'percentage',
                                parseFloat(e.target.value) || 0,
                              )
                            }
                            className="w-full rounded-md border border-gray-300 py-1.5 px-2 text-right text-sm focus:border-blue-500 focus:outline-none"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                            %
                          </span>
                        </div>
                      )}
                      {splitType === 'shares' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateParticipantValue(
                                memberId,
                                'shares',
                                Math.max(1, participantData.shares - 1),
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                          >
                            -
                          </button>
                          <span className="w-8 text-center text-sm font-medium">
                            {participantData.shares}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateParticipantValue(memberId, 'shares', participantData.shares + 1)
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Calculated Amount */}
                  <span
                    className={`w-20 text-right text-sm font-medium ${
                      split.isParticipating ? 'text-gray-900' : 'text-gray-400'
                    }`}
                  >
                    {formatLocale(split.amount)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Total validation */}
          {parseFloat(amount) > 0 && (
            <div
              className={`mt-2 flex items-center justify-between rounded-lg p-2 text-sm ${
                Math.abs(totalSplitAmount - parseFloat(amount)) < 0.01
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              <span>Total split:</span>
              <span className="font-medium">{formatLocale(totalSplitAmount)}</span>
              {Math.abs(totalSplitAmount - parseFloat(amount)) >= 0.01 && (
                <span className="text-xs">
                  ({totalSplitAmount > parseFloat(amount) ? '+' : ''}
                  {formatLocale(totalSplitAmount - parseFloat(amount))} difference)
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid || addExpenseMutation.isPending}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {addExpenseMutation.isPending ? 'Adding...' : 'Add Expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
