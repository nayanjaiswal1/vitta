import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Users, TrendingUp, Repeat, Loader2 } from 'lucide-react';
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/design-system';
import { DatePicker } from '@/components/ui/date-picker';
import Modal from '@/components/ui/Modal';
import { toast } from 'sonner';
import { useCurrency } from '@/hooks/useCurrency';
import { useGroups } from '@/features/groups/hooks/useGroups';
import { useInvestments } from '@/features/investments/hooks/useInvestments';

interface LinkTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: any;
}

type LinkType = 'group_expense' | 'investment' | 'shared_expense' | 'recurring';

interface LinkFormData {
  linkType: LinkType | '';
  selectedGroupId: string;
  splitMethod: string;
  selectedInvestmentId: string;
  investmentAmount: string;
  recurringFrequency: string;
  recurringStartDate: string;
}

export function LinkTransactionModal({ isOpen, onClose, transaction }: LinkTransactionModalProps) {
  const navigate = useNavigate();
  const { symbol, formatLocale } = useCurrency();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, watch, setValue, reset } = useForm<LinkFormData>({
    defaultValues: {
      linkType: '',
      selectedGroupId: '',
      splitMethod: 'equal',
      selectedInvestmentId: '',
      investmentAmount: '',
      recurringFrequency: 'monthly',
      recurringStartDate: new Date().toISOString().split('T')[0],
    },
  });

  const linkType = watch('linkType');
  const selectedGroupId = watch('selectedGroupId');
  const splitMethod = watch('splitMethod');
  const selectedInvestmentId = watch('selectedInvestmentId');
  const recurringFrequency = watch('recurringFrequency');
  const recurringStartDate = watch('recurringStartDate');

  // Fetch groups
  const { data: groups = [] } = useGroups();

  // Fetch investments
  const { data: investments = [] } = useInvestments();

  // Reset form when transaction changes
  useEffect(() => {
    if (transaction) {
      setValue('investmentAmount', transaction.amount?.toString() || '');
      setValue('recurringStartDate', transaction.date || new Date().toISOString().split('T')[0]);
    }
  }, [transaction, setValue]);

  const resetForm = () => {
    reset({
      linkType: '',
      selectedGroupId: '',
      splitMethod: 'equal',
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Link Transaction"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={isSubmitting || !linkType}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Continue
          </Button>
        </>
      }
    >
      <div className="space-y-4 pt-4">
        {/* Transaction Info */}
        <div className="rounded-lg bg-muted/10 p-3">
          <p className="text-sm text-muted-foreground">Linking transaction:</p>
          <p className="font-medium">{transaction?.description || 'Unknown'}</p>
          <p className="text-sm text-muted-foreground">
            {formatLocale(Number(transaction?.amount || 0))}
          </p>
        </div>

        {/* Link Type Selection */}
        <div>
          <Label>What do you want to link this to?</Label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {[
              { value: 'group_expense', label: 'Group Expense', icon: Users },
              { value: 'shared_expense', label: 'Shared Expense', icon: Users },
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
                <SelectTrigger aria-label="Select Group">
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
                <SelectTrigger aria-label="Split Method">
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
                <SelectTrigger aria-label="Select Group">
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
                <SelectTrigger aria-label="Select Investment (optional - create new if none)">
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
              <Input
                aria-label="Amount to Add"
                type="number"
                {...register('investmentAmount')}
                placeholder="0.00"
              />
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
                <SelectTrigger aria-label="Frequency">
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
              <DatePicker
                value={recurringStartDate}
                onChange={(value) => setValue('recurringStartDate', value, { shouldDirty: true })}
                className="w-full"
                aria-label="Start Date"
              />
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
