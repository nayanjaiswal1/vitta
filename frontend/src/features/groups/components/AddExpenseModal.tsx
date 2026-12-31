import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import { Users, Check, Percent, Hash, Equal, Calculator } from 'lucide-react';
import { memberName } from '../utils/groupMembers';
import { useCurrency } from '@/hooks/useCurrency';
import Modal from '@components/ui/Modal';
import { toast } from 'sonner';
import { ActionButtons } from '@/components/shared';
import { FormInput } from '@/components/ui/form-input';
import { Button } from '@/design-system';
import { DatePicker } from '@/components/ui/date-picker';
import type {
  SplitType,
  ParticipantSplit,
  GroupMember,
  AddExpenseFormData,
} from '@/types/transaction.types';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  members: GroupMember[];
  currentUserId?: string;
}

const addExpenseSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  amount: z.string().min(1, 'Amount is required'),
  date: z.string().min(1, 'Date is required'),
  paidBy: z.string().min(1, 'Please select who paid'),
  splitType: z.enum(['equal', 'exact', 'percentage', 'shares']),
});

export function AddExpenseModal({
  isOpen,
  onClose,
  groupId,
  members,
  currentUserId,
}: AddExpenseModalProps) {
  const queryClient = useQueryClient();
  const { symbol, formatLocale } = useCurrency();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AddExpenseFormData>({
    resolver: zodResolver(addExpenseSchema),
    defaultValues: {
      description: '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      paidBy: '',
      splitType: 'equal',
    },
  });

  const amount = watch('amount');
  const paidBy = watch('paidBy');
  const date = watch('date');
  const splitType = watch('splitType');

  const [participantSplits, setParticipantSplits] = useState<ParticipantSplit[]>([]);

  useEffect(() => {
    if (members.length > 0) {
      const currentMember = members.find(
        (m) => m.userId === currentUserId || m.user?.id === currentUserId,
      );
      if (currentMember && !paidBy) {
        setValue('paidBy', currentMember.userId || currentMember.id);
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
  }, [members, currentUserId, paidBy, setValue]);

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

  const totalSplitAmount = useMemo(() => {
    return calculateSplits.reduce((sum, p) => sum + (p.isParticipating ? p.amount : 0), 0);
  }, [calculateSplits]);

  const isValid = useMemo(() => {
    const amountNum = parseFloat(amount) || 0;
    const diff = Math.abs(totalSplitAmount - amountNum);
    return (
      amount?.trim() &&
      amountNum > 0 &&
      paidBy &&
      participantSplits.some((p) => p.isParticipating) &&
      diff < 0.01
    );
  }, [amount, paidBy, participantSplits, totalSplitAmount]);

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
    reset();
    onClose();
  };

  const onSubmit = (data: AddExpenseFormData) => {
    if (!data.amount || !data.paidBy) return;

    const amountNum = parseFloat(data.amount);
    const splits: Record<string, number> = {};
    calculateSplits.forEach((p) => {
      if (p.isParticipating && p.amount > 0) {
        splits[p.memberId] = p.amount;
      }
    });

    addExpenseMutation.mutate({
      description: data.description,
      amount: amountNum,
      date: data.date,
      paidBy: data.paidBy,
      splitType: data.splitType === 'equal' ? 'equal' : 'custom',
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

  const isMe = (member: GroupMember) =>
    member.userId === currentUserId || member.user?.id === currentUserId;
  const getMemberName = (member: GroupMember) => (isMe(member) ? 'You' : memberName(member));

  const presets = [10, 20, 50, 100, 200, 500];

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Expense" size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormInput
          label="Description"
          type="text"
          {...register('description')}
          placeholder="e.g., Dinner, Groceries, Rent..."
          autoFocus
          errorMessage={errors.description?.message}
        />

        <div>
          <FormInput
            label="Amount"
            type="number"
            step="0.01"
            min="0"
            {...register('amount')}
            placeholder={`${symbol()} 0.00`}
            inputSize="lg"
            className="text-xl font-semibold"
            errorMessage={errors.amount?.message}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {presets.map((preset) => (
              <Button
                key={preset}
                type="button"
                onClick={() => setValue('amount', preset.toString())}
                variant="outline"
                size="sm"
              >
                {symbol()}
                {preset}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">Date</label>
          <DatePicker
            value={date}
            onChange={(value) =>
              setValue('date', value, { shouldDirty: true, shouldValidate: true })
            }
            className="w-full"
            aria-label="Date"
          />
          {errors.date?.message && (
            <p className="mt-1 text-xs text-destructive">{errors.date.message}</p>
          )}
        </div>

        <div>
          <input type="hidden" {...register('paidBy')} />
          <label className="mb-1.5 block text-sm font-medium text-foreground">Paid by</label>
          <div className={`grid grid-cols-2 gap-2 ${members.length > 2 ? 'sm:grid-cols-3' : ''}`}>
            {members.map((member) => {
              const memberId = member.userId || member.id;
              const isSelected = paidBy === memberId;
              return (
                <Button
                  key={memberId}
                  type="button"
                  onClick={() => setValue('paidBy', memberId)}
                  variant="ghost"
                  className={`flex items-center gap-2 rounded-lg border p-2.5 h-auto text-left transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary/5 text-foreground'
                      : 'border-border bg-card text-foreground hover:bg-accent/50'
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      isSelected ? 'bg-primary/20' : 'bg-muted'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                  </div>
                  <span className="truncate text-sm font-medium">{getMemberName(member)}</span>
                  {isSelected && <Check className="ml-auto h-4 w-4 text-primary" />}
                </Button>
              );
            })}
          </div>
          {errors.paidBy && (
            <p className="mt-1 text-sm text-destructive">{errors.paidBy.message}</p>
          )}
        </div>

        <div>
          <input type="hidden" {...register('splitType')} />
          <label className="mb-1.5 block text-sm font-medium text-foreground">Split method</label>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
            {[
              { type: 'equal' as SplitType, icon: Equal, label: 'Equal' },
              { type: 'exact' as SplitType, icon: Hash, label: 'Exact' },
              { type: 'percentage' as SplitType, icon: Percent, label: '%' },
              { type: 'shares' as SplitType, icon: Calculator, label: 'Shares' },
            ].map(({ type, icon: Icon, label }) => (
              <Button
                key={type}
                type="button"
                onClick={() => setValue('splitType', type)}
                variant={splitType === type ? 'secondary' : 'ghost'}
                size="sm"
                className="flex items-center justify-center gap-1.5"
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-foreground">Split between</label>
            <span className="text-xs text-muted-foreground">
              {participantSplits.filter((p) => p.isParticipating).length} of {members.length}{' '}
              selected
            </span>
          </div>

          <div className="space-y-2 rounded-lg border border-border p-2">
            {members.map((member) => {
              const memberId = member.userId || member.id;
              const split = calculateSplits.find((p) => p.memberId === memberId);
              const participantData = participantSplits.find((p) => p.memberId === memberId);

              if (!split || !participantData) return null;

              return (
                <div
                  key={memberId}
                  className={`flex items-center gap-3 rounded-lg p-2.5 transition-colors ${
                    split.isParticipating ? 'bg-muted/50' : 'opacity-50'
                  }`}
                >
                  <Button
                    type="button"
                    variant={split.isParticipating ? 'default' : 'outline'}
                    size="icon"
                    aria-label="Include in split"
                    aria-pressed={split.isParticipating}
                    onClick={() => toggleParticipant(memberId)}
                    className="h-6 w-6 rounded-md border-2"
                  >
                    {split.isParticipating && <Check className="h-4 w-4" />}
                  </Button>

                  <span className="flex-1 text-sm font-medium text-foreground">
                    {getMemberName(member)}
                  </span>

                  {split.isParticipating && splitType !== 'equal' && (
                    <div className="flex items-center gap-2">
                      {splitType === 'exact' && (
                        <div className="relative w-24">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                            {symbol()}
                          </span>
                          <input
                            aria-label="Share amount"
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
                            className="w-full rounded-md border border-border bg-background py-1.5 pl-6 pr-2 text-right text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
                          />
                        </div>
                      )}
                      {splitType === 'percentage' && (
                        <div className="relative w-20">
                          <input
                            aria-label="Share percentage"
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
                            className="w-full rounded-md border border-border bg-background py-1.5 px-2 text-right text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                            %
                          </span>
                        </div>
                      )}
                      {splitType === 'shares' && (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            onClick={() =>
                              updateParticipantValue(
                                memberId,
                                'shares',
                                Math.max(1, participantData.shares - 1),
                              )
                            }
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            aria-label="Fewer shares"
                          >
                            -
                          </Button>
                          <span className="w-8 text-center text-sm font-medium text-foreground">
                            {participantData.shares}
                          </span>
                          <Button
                            type="button"
                            onClick={() =>
                              updateParticipantValue(memberId, 'shares', participantData.shares + 1)
                            }
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            aria-label="More shares"
                          >
                            +
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  <span
                    className={`w-20 text-right text-sm font-medium ${
                      split.isParticipating ? 'text-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    {formatLocale(split.amount)}
                  </span>
                </div>
              );
            })}
          </div>

          {parseFloat(amount) > 0 && (
            <div
              className={`mt-2 flex items-center justify-between rounded-lg p-2 text-sm ${
                Math.abs(totalSplitAmount - parseFloat(amount)) < 0.01
                  ? 'bg-success/10 text-success'
                  : 'bg-destructive/10 text-destructive'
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

        <ActionButtons
          onCancel={handleClose}
          submitLabel={addExpenseMutation.isPending ? 'Adding...' : 'Add Expense'}
          isLoading={addExpenseMutation.isPending}
          isDisabled={!isValid}
          submitType="submit"
        />
      </form>
    </Modal>
  );
}
