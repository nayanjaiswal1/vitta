import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { X, Users, DollarSign, TrendingUp, Repeat, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { groupsApi, lendBorrowApi, investmentsApi, sharedExpensesApi } from '@services/api';
import { useCurrency } from '@/hooks/useCurrency';

interface LinkTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: any;
}

type LinkType = 'group_expense' | 'lend' | 'borrow' | 'investment' | 'shared_expense' | 'recurring';

export function LinkTransactionModal({ isOpen, onClose, transaction }: LinkTransactionModalProps) {
  const navigate = useNavigate();
  const { symbol } = useCurrency();
  const [linkType, setLinkType] = useState<LinkType | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [splitMethod, setSplitMethod] = useState('equal');
  const [personName, setPersonName] = useState('');
  const [personEmail, setPersonEmail] = useState('');
  const [lendAmount, setLendAmount] = useState('');
  const [lendNotes, setLendNotes] = useState('');
  const [selectedInvestmentId, setSelectedInvestmentId] = useState('');
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [recurringFrequency, setRecurringFrequency] = useState('monthly');
  const [recurringStartDate, setRecurringStartDate] = useState('');

  // Fetch groups
  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: () => groupsApi.getAll(),
    enabled: isOpen && (linkType === 'group_expense' || linkType === 'shared_expense'),
  });

  // Fetch lend-borrow records
  const { data: lendBorrowRecords = [] } = useQuery({
    queryKey: ['lend-borrow'],
    queryFn: () => lendBorrowApi.getAll(),
    enabled: isOpen && (linkType === 'lend' || linkType === 'borrow'),
  });

  // Fetch investments
  const { data: investments = [] } = useQuery({
    queryKey: ['investments'],
    queryFn: () => investmentsApi.getAll(),
    enabled: isOpen && linkType === 'investment',
  });

  // Reset form when transaction changes
  useEffect(() => {
    if (transaction) {
      setLendAmount(transaction.amount?.toString() || '');
      setInvestmentAmount(transaction.amount?.toString() || '');
      setRecurringStartDate(transaction.date || new Date().toISOString().split('T')[0]);
    }
  }, [transaction]);

  const resetForm = () => {
    setLinkType('');
    setSelectedGroupId('');
    setSplitMethod('equal');
    setPersonName('');
    setPersonEmail('');
    setLendAmount(transaction?.amount?.toString() || '');
    setLendNotes('');
    setSelectedInvestmentId('');
    setInvestmentAmount(transaction?.amount?.toString() || '');
    setRecurringFrequency('monthly');
    setRecurringStartDate(transaction?.date || new Date().toISOString().split('T')[0]);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!linkType) {
      toast.error('Please select a link type');
      return;
    }

    setIsSubmitting(true);

    try {
      switch (linkType) {
        case 'group_expense':
          if (!selectedGroupId) {
            toast.error('Please select a group');
            setIsSubmitting(false);
            return;
          }
          navigate(
            `/groups/expenses/new?fromTransaction=${transaction.id}&groupId=${selectedGroupId}&splitMethod=${splitMethod}`,
          );
          break;

        case 'shared_expense':
          if (!selectedGroupId) {
            toast.error('Please select a group');
            setIsSubmitting(false);
            return;
          }
          navigate(
            `/groups/expenses/new?fromTransaction=${transaction.id}&groupId=${selectedGroupId}&type=shared`,
          );
          break;

        case 'lend':
          if (!personName) {
            toast.error('Please enter person name');
            setIsSubmitting(false);
            return;
          }
          navigate(
            `/lend-borrow/new?fromTransaction=${transaction.id}&type=lend&personName=${encodeURIComponent(personName)}&personEmail=${encodeURIComponent(personEmail)}&amount=${lendAmount}&notes=${encodeURIComponent(lendNotes)}`,
          );
          break;

        case 'borrow':
          if (!personName) {
            toast.error('Please enter person name');
            setIsSubmitting(false);
            return;
          }
          navigate(
            `/lend-borrow/new?fromTransaction=${transaction.id}&type=borrow&personName=${encodeURIComponent(personName)}&personEmail=${encodeURIComponent(personEmail)}&amount=${lendAmount}&notes=${encodeURIComponent(lendNotes)}`,
          );
          break;

        case 'investment':
          navigate(
            `/investments/new?fromTransaction=${transaction.id}&investmentId=${selectedInvestmentId}&amount=${investmentAmount}`,
          );
          break;

        case 'recurring':
          navigate(
            `/transactions/${transaction.id}/recurring/new?frequency=${recurringFrequency}&startDate=${recurringStartDate}`,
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
      <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Link Transaction</h2>
          <button onClick={handleClose} className="rounded-full p-1 hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 px-6 py-4">
          {/* Transaction Info */}
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-sm text-gray-500">Linking transaction:</p>
            <p className="font-medium">{transaction?.description || 'Unknown'}</p>
            <p className="text-sm text-gray-600">
              {symbol}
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
                <button
                  key={type.value}
                  onClick={() => setLinkType(type.value as LinkType)}
                  className={`flex items-center gap-2 rounded-lg border p-3 text-sm transition ${
                    linkType === type.value
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <type.icon className="h-4 w-4" />
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          {/* Group Expense Fields */}
          {linkType === 'group_expense' && (
            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="font-medium">Group Expense Options</h3>

              <div>
                <Label>Select Group</Label>
                <Select value={selectedGroupId} onValueChange={setSelectedGroupId}>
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
                <Select value={splitMethod} onValueChange={setSplitMethod}>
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
                <Select value={selectedGroupId} onValueChange={setSelectedGroupId}>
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
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="Enter person's name"
                />
              </div>

              <div>
                <Label>Person Email (optional)</Label>
                <Input
                  type="email"
                  value={personEmail}
                  onChange={(e) => setPersonEmail(e.target.value)}
                  placeholder="person@email.com"
                />
              </div>

              <div>
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={lendAmount}
                  onChange={(e) => setLendAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>

              <div>
                <Label>Notes (optional)</Label>
                <Input
                  value={lendNotes}
                  onChange={(e) => setLendNotes(e.target.value)}
                  placeholder="Any additional notes"
                />
              </div>
            </div>
          )}

          {/* Investment Fields */}
          {linkType === 'investment' && (
            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="font-medium">Link to Investment</h3>

              <div>
                <Label>Select Investment (optional - create new if none)</Label>
                <Select value={selectedInvestmentId} onValueChange={setSelectedInvestmentId}>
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
                <Input
                  type="number"
                  value={investmentAmount}
                  onChange={(e) => setInvestmentAmount(e.target.value)}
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
                <Select value={recurringFrequency} onValueChange={setRecurringFrequency}>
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
                <Input
                  type="date"
                  value={recurringStartDate}
                  onChange={(e) => setRecurringStartDate(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t px-6 py-4">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || !linkType}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
