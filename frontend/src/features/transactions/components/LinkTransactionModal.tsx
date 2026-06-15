import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { X, Users, DollarSign, TrendingUp, Repeat, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/design-system/Input';
import { Label } from '@/design-system/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/design-system/Select';
import { toast } from 'react-hot-toast';
import { sharedExpensesApi } from '@services/api';
import { useCurrency } from '@/hooks/useCurrency';
import { useGroups } from '@/features/groups/hooks/useGroups';
import { useLendBorrow } from '@/features/lend-borrow/hooks/useLendBorrow';
import { useInvestments } from '@/features/investments/hooks/useInvestments';

interface LinkTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: any;
}

type LinkType = 'group_expense' | 'lend' | 'borrow' | 'investment' | 'shared_expense' | 'recurring';

interface LinkFormData {
  linkType: LinkType | '';
  selectedGroupId: string;
  splitMethod: string;
  personName: string;
  personEmail: string;
  lendAmount: string;
  lendNotes: string;
  selectedInvestmentId: string;
  investmentAmount: string;
  recurringFrequency: string;
  recurringStartDate: string;
}

export function LinkTransactionModal({ isOpen, onClose, transaction }: LinkTransactionModalProps) {
  const navigate = useNavigate();
  const { symbol } = useCurrency();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<LinkFormData>({
    defaultValues: {
      linkType: '',
      selectedGroupId: '',
      splitMethod: 'equal',
      personName: '',
      personEmail: '',
      lendAmount: '',
      lendNotes: '',
      selectedInvestmentId: '',
      investmentAmount: '',
      recurringFrequency: 'monthly',
      recurringStartDate: new Date().toISOString().split('T')[0],
    },
  });

  const linkType = watch('linkType');
  const selectedGroupId = watch('selectedGroupId');
  const splitMethod = watch('splitMethod');
  const personName = watch('personName');
  const personEmail = watch('personEmail');
  const lendAmount = watch('lendAmount');
  const lendNotes = watch('lendNotes');
  const selectedInvestmentId = watch('selectedInvestmentId');
  const investmentAmount = watch('investmentAmount');
  const recurringFrequency = watch('recurringFrequency');
  const recurringStartDate = watch('recurringStartDate');

  // Fetch groups
  const { data: groups = [] } = useGroups();

  // Fetch lend-borrow records
  const { data: lendBorrowRecords = [] } = useLendBorrow();

  // Fetch investments
  const { data: investments = [] } = useInvestments();

  // Reset form when transaction changes
  useEffect(() => {
    if (transaction) {
      setValue('lendAmount', transaction.amount?.toString() || '');
      setValue('investmentAmount', transaction.amount?.toString() || '');
      setValue('recurringStartDate', transaction.date || new Date().toISOString().split('T')[0]);
    }
  }, [transaction, setValue]);

  const resetForm = () => {
    reset({
      linkType: '',
      selectedGroupId: '',
      splitMethod: 'equal',
      personName: '',
      personEmail: '',
      lendAmount: transaction?.amount?.toString() || '',
      lendNotes: '',
      selectedInvestmentId: '',
      investmentAmount: transaction?.amount?.toString() || '',
      recurringFrequency: 'monthly',
      recurringStartDate: transaction?.date || new Date().toISOString().split('T')[0],
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const onSubmit = async (data: LinkFormData) => {
    if (!data.linkType) {
      toast.error('Please select a link type');
      return;
    }

    setIsSubmitting(true);

    try {
      switch (data.linkType) {
        case 'group_expense':
          if (!data.selectedGroupId) {
            toast.error('Please select a group');
            setIsSubmitting(false);
            return;
          }
          navigate(
            `/groups/${data.selectedGroupId}?fromTransaction=${transaction.id}&splitMethod=${data.splitMethod}`,
          );
          break;

        case 'shared_expense':
          if (!data.selectedGroupId) {
            toast.error('Please select a group');
            setIsSubmitting(false);
            return;
          }
          navigate(`/groups/${data.selectedGroupId}?fromTransaction=${transaction.id}&type=shared`);
          break;

        case 'lend':
          if (!data.personName) {
            toast.error('Please enter person name');
            setIsSubmitting(false);
            return;
          }
          navigate(
            `/lend-borrow/new?fromTransaction=${transaction.id}&type=lend&personName=${encodeURIComponent(data.personName)}&personEmail=${encodeURIComponent(data.personEmail)}&amount=${data.lendAmount}&notes=${encodeURIComponent(data.lendNotes)}`,
          );
          break;

        case 'borrow':
          if (!data.personName) {
            toast.error('Please enter person name');
            setIsSubmitting(false);
            return;
          }
          navigate(
            `/lend-borrow/new?fromTransaction=${transaction.id}&type=borrow&personName=${encodeURIComponent(data.personName)}&personEmail=${encodeURIComponent(data.personEmail)}&amount=${data.lendAmount}&notes=${encodeURIComponent(data.lendNotes)}`,
          );
          break;

        case 'investment':
          navigate(
            `/investments/new?fromTransaction=${transaction.id}&investmentId=${data.selectedInvestmentId}&amount=${data.investmentAmount}`,
          );
          break;

        case 'recurring':
          navigate(
            `/transactions?fromTransaction=${transaction.id}&recurring=true&frequency=${data.recurringFrequency}&startDate=${data.recurringStartDate}`,
          );
          break;
      }
      handleClose();
    } catch (error) {
      toast.error('Failed to link transaction');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg rounded-xl bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Link Transaction</h2>
          <Button onClick={handleClose} variant="ghost" size="icon">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="space-y-4 px-6 py-4">
          {/* Transaction Info */}
          <div className="rounded-lg bg-muted/10 p-3">
            <p className="text-sm text-muted-foreground">Linking transaction:</p>
            <p className="font-medium">{transaction?.description || 'Unknown'}</p>
            <p className="text-sm text-muted-foreground">
              {symbol()}
              {Number(transaction?.amount || 0).toFixed(2)}
            </p>
          </div>

          {/* Link Type Selection */}
          <div>
            <Label>What do you want to link this to?</Label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                { value: 'group_expense', label: 'Group Expense', icon: Users },
                { value: 'shared_expense', label: 'Shared Expense', icon: Users },
                { value: 'lend', label: 'I Lent Money', icon: DollarSign },
                { value: 'borrow', label: 'I Owe Money', icon: DollarSign },
                { value: 'investment', label: 'Investment', icon: TrendingUp },
                { value: 'recurring', label: 'Recurring', icon: Repeat },
              ].map((type) => (
                <Button
                  key={type.value}
                  onClick={() => setValue('linkType', type.value as LinkType)}
                  variant="ghost"
                  className={`flex items-center gap-2 rounded-lg border p-3 text-sm transition ${
                    linkType === type.value
                      ? 'border-primary/20 bg-primary/10 text-primary'
                      : 'border-border hover:border-border'
                  }`}
                >
                  <type.icon className="h-4 w-4" />
                  {type.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Group Expense Fields */}
          {linkType === 'group_expense' && (
            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="font-medium">Group Expense Options</h3>

              <div>
                <Label>Select Group</Label>
                <Select
                  value={selectedGroupId}
                  onValueChange={(val) => setValue('selectedGroupId', val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a group" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(groups) &&
                      groups.map((group: any) => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Split Method</Label>
                <Select value={splitMethod} onValueChange={(val) => setValue('splitMethod', val)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="equal">Split Equally</SelectItem>
                    <SelectItem value="percentage">By Percentage</SelectItem>
                    <SelectItem value="exact">Exact Amounts</SelectItem>
                    <SelectItem value="shares">By Shares</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Shared Expense Fields */}
          {linkType === 'shared_expense' && (
            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="font-medium">Shared Expense Options</h3>

              <div>
                <Label>Select Group</Label>
                <Select
                  value={selectedGroupId}
                  onValueChange={(val) => setValue('selectedGroupId', val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a group" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(groups) &&
                      groups.map((group: any) => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Lend/Borrow Fields */}
          {(linkType === 'lend' || linkType === 'borrow') && (
            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="font-medium">
                {linkType === 'lend'
                  ? 'Lend Money (You lent to someone)'
                  : 'Borrow Money (You owe someone)'}
              </h3>

              <div>
                <Label>Person Name *</Label>
                <Input
                  {...register('personName', { required: true })}
                  placeholder="Enter person's name"
                />
              </div>

              <div>
                <Label>Person Email (optional)</Label>
                <Input type="email" {...register('personEmail')} placeholder="person@email.com" />
              </div>

              <div>
                <Label>Amount</Label>
                <Input type="number" {...register('lendAmount')} placeholder="0.00" />
              </div>

              <div>
                <Label>Notes (optional)</Label>
                <Input {...register('lendNotes')} placeholder="Any additional notes" />
              </div>
            </div>
          )}

          {/* Investment Fields */}
          {linkType === 'investment' && (
            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="font-medium">Link to Investment</h3>

              <div>
                <Label>Select Investment (optional - create new if none)</Label>
                <Select
                  value={selectedInvestmentId}
                  onValueChange={(val) => setValue('selectedInvestmentId', val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose existing or create new" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__new__">+ Create New Investment</SelectItem>
                    {Array.isArray(investments) &&
                      investments.map((inv: any) => (
                        <SelectItem key={inv.id} value={inv.id}>
                          {inv.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Amount to Add</Label>
                <Input type="number" {...register('investmentAmount')} placeholder="0.00" />
              </div>
            </div>
          )}

          {/* Recurring Fields */}
          {linkType === 'recurring' && (
            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="font-medium">Set as Recurring Transaction</h3>

              <div>
                <Label>Frequency</Label>
                <Select
                  value={recurringFrequency}
                  onValueChange={(val) => setValue('recurringFrequency', val)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="biweekly">Bi-weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Start Date</Label>
                <Input type="date" {...register('recurringStartDate')} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t px-6 py-4">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={isSubmitting || !linkType}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
