import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import { DollarSign, Users } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import Modal from '@components/ui/Modal';
import { SelectableCard, FormInput, ActionButtons } from '@/components/shared';

interface QuickExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  members: any[];
}

export function QuickExpenseModal({ isOpen, onClose, groupId, members }: QuickExpenseModalProps) {
  const queryClient = useQueryClient();
  const { symbol } = useCurrency();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitType, setSplitType] = useState<'equal' | 'you-paid' | 'they-paid'>('equal');

  const addTransactionMutation = useMutation({
    mutationFn: (data: any) => groupsApi.addTransaction(groupId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      queryClient.invalidateQueries({ queryKey: ['group-transactions', groupId] });
      queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
      handleClose();
    },
  });

  const handleClose = () => {
    setAmount('');
    setDescription('');
    setPaidBy('');
    setSplitType('equal');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || !paidBy) return;

    const amountNum = parseFloat(amount);
    const splits: Record<string, number> = {};

    // Calculate splits based on type
    if (splitType === 'equal') {
      const perPerson = amountNum / members.length;
      members.forEach((member) => {
        const memberId = member.userId || member.id;
        splits[memberId] = perPerson;
      });
    } else if (splitType === 'you-paid') {
      // You paid, other person owes all
      const otherMember = members.find((m) => (m.userId || m.id) !== paidBy);
      if (otherMember) {
        splits[otherMember.userId || otherMember.id] = amountNum;
      }
    } else if (splitType === 'they-paid') {
      // They paid, you owe all
      splits[paidBy] = amountNum;
    }

    addTransactionMutation.mutate({
      description: description || 'Quick expense',
      amount: amountNum,
      date: new Date().toISOString().split('T')[0],
      paidBy,
      splitType: 'custom',
      splits,
    });
  };

  // Quick presets
  const presets = [10, 20, 50, 100, 200, 500];

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Quick Expense" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Amount Input */}
        <div>
          <FormInput
            label="Amount"
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            leftIcon={DollarSign}
            size="lg"
            autoFocus
            className="text-2xl font-semibold"
          />

          {/* Quick Amount Presets */}
          <div className="mt-2 flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(preset.toString())}
                className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-foreground hover:bg-accent/50 transition-colors"
              >
                {symbol()}
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Description (Optional) */}
        <FormInput
          label="Description (optional)"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g., Lunch, Coffee, Groceries..."
        />

        {/* Who Paid */}
        <div>
          <label className="mb-2 block text-sm font-medium text-foreground">Who paid?</label>
          <div className="space-y-2">
            {members.map((member) => (
              <SelectableCard
                key={member.id}
                isSelected={paidBy === (member.userId || member.id)}
                onClick={() => setPaidBy(member.userId || member.id)}
                title={
                  member.isExternalContact
                    ? member.externalName
                    : `${member.user?.firstName} ${member.user?.lastName}` || 'You'
                }
                icon={Users}
              />
            ))}
          </div>
        </div>

        {/* Split Type (Simple Options) */}
        <div>
          <label className="mb-2 block text-sm font-medium text-foreground">How to split?</label>
          <div className="space-y-2">
            <SelectableCard
              isSelected={splitType === 'equal'}
              onClick={() => setSplitType('equal')}
              title="Split Equally"
              description="Everyone pays equal share"
            />

            {members.length === 2 && (
              <>
                <SelectableCard
                  isSelected={splitType === 'you-paid'}
                  onClick={() => setSplitType('you-paid')}
                  title="You paid for them"
                  description="They owe you the full amount"
                />

                <SelectableCard
                  isSelected={splitType === 'they-paid'}
                  onClick={() => setSplitType('they-paid')}
                  title="They paid for you"
                  description="You owe them the full amount"
                />
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <ActionButtons
          onCancel={handleClose}
          submitLabel={addTransactionMutation.isPending ? 'Adding...' : 'Add Expense'}
          isLoading={addTransactionMutation.isPending}
          isDisabled={!amount || !paidBy}
          submitType="submit"
          className="pt-4"
        />
      </form>
    </Modal>
  );
}

