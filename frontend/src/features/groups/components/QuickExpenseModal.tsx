import { useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import Modal from '@components/ui/Modal';
import { FormInput } from '@/components/ui/form-input';
import { ActionButtons } from '@/components/shared';
import {
  AmountInput,
  MemberSelector,
  SplitTypeSelector,
  TwoStepForm,
  StepContent,
  StepNavigation,
} from '@/components/form';
import { z } from 'zod';

const quickExpenseSchema = z.object({
  amount: z.string().min(1, 'Amount is required'),
  description: z.string().optional(),
  paidBy: z.string().min(1, 'Please select who paid'),
  splitType: z.enum(['equal', 'you-paid', 'they-paid']),
});

type QuickExpenseFormData = z.infer<typeof quickExpenseSchema>;

interface QuickExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  members: any[];
}

const presets = [10, 20, 50, 100, 200, 500];

export function QuickExpenseModal({ isOpen, onClose, groupId, members }: QuickExpenseModalProps) {
  const queryClient = useQueryClient();

  const addTransactionMutation = useMutation({
    mutationFn: (data: any) => groupsApi.addTransaction(groupId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      queryClient.invalidateQueries({ queryKey: ['group-transactions', groupId] });
      queryClient.invalidateQueries({ queryKey: ['group-balances', groupId] });
      onClose();
    },
  });

  const onSubmit = (data: QuickExpenseFormData) => {
    const amountNum = parseFloat(data.amount);
    const splits: Record<string, number> = {};

    if (data.splitType === 'equal') {
      const perPerson = amountNum / members.length;
      members.forEach((member) => {
        const memberId = member.userId || member.id;
        splits[memberId] = perPerson;
      });
    } else if (data.splitType === 'you-paid') {
      const otherMember = members.find((m) => (m.userId || m.id) !== data.paidBy);
      if (otherMember) {
        splits[otherMember.userId || otherMember.id] = amountNum;
      }
    } else if (data.splitType === 'they-paid') {
      splits[data.paidBy] = amountNum;
    }

    addTransactionMutation.mutate({
      description: data.description || 'Quick expense',
      amount: amountNum,
      date: new Date().toISOString().split('T')[0],
      paidBy: data.paidBy,
      splitType: 'custom',
      splits,
    });
  };

  const splitTypes =
    members.length === 2
      ? [
          {
            type: 'equal' as const,
            label: 'Split Equally',
            description: 'Everyone pays equal share',
          },
          {
            type: 'you-paid' as const,
            label: 'You paid',
            description: 'They owe you the full amount',
          },
          {
            type: 'they-paid' as const,
            label: 'They paid',
            description: 'You owe them the full amount',
          },
        ]
      : [
          {
            type: 'equal' as const,
            label: 'Split Equally',
            description: 'Everyone pays equal share',
          },
        ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Quick Expense" size="md">
      <TwoStepFormWrapper
        members={members}
        presets={presets}
        splitTypes={splitTypes}
        onSubmit={onSubmit}
        isLoading={addTransactionMutation.isPending}
        onCancel={onClose}
      />
    </Modal>
  );
}

import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

function TwoStepFormWrapper({
  members,
  presets,
  splitTypes,
  onSubmit,
  isLoading,
  onCancel,
}: {
  members: any[];
  presets: number[];
  splitTypes: Array<{
    type: 'equal' | 'you-paid' | 'they-paid';
    label: string;
    description?: string;
  }>;
  onSubmit: (data: QuickExpenseFormData) => void;
  isLoading: boolean;
  onCancel: () => void;
}) {
  const [step, setStep] = useState(1);
  const methods = useForm<QuickExpenseFormData>({
    resolver: zodResolver(quickExpenseSchema),
    defaultValues: { amount: '', description: '', paidBy: '', splitType: 'equal' },
  });

  const { handleSubmit, watch, setValue, trigger } = methods;
  const amount = watch('amount');
  const paidBy = watch('paidBy');

  const handleNext = async () => {
    const isValid = await trigger(['amount', 'paidBy']);
    if (isValid) setStep(2);
  };

  const handleBack = () => setStep(1);

  const handleClose = () => {
    setStep(1);
    methods.reset();
    onCancel();
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <TwoStepForm
          steps={[
            { number: 1, title: 'Amount' },
            { number: 2, title: 'Details' },
          ]}
          currentStep={step}
        >
          <StepContent step={1} currentStep={step}>
            <div className="space-y-4">
              <AmountInput name="amount" label="Amount" presets={presets} required />

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Description (optional)
                </label>
                <input
                  type="text"
                  {...methods.register('description')}
                  placeholder="e.g., Lunch, Coffee..."
                  className="w-full rounded-lg border border-border px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <MemberSelector name="paidBy" members={members} label="Who paid?" required />

              <StepNavigation
                currentStep={step}
                totalSteps={2}
                onNext={handleNext}
                isNextDisabled={!amount || !paidBy}
                nextLabel="Next: Split"
              />
            </div>
          </StepContent>

          <StepContent step={2} currentStep={step}>
            <div className="space-y-4">
              <SplitTypeSelector name="splitType" splitTypes={splitTypes as any} />

              <StepNavigation
                currentStep={step}
                totalSteps={2}
                onBack={handleBack}
                onSubmit={handleSubmit(onSubmit)}
                isSubmitting={isLoading}
                submitLabel={isLoading ? 'Adding...' : 'Add Expense'}
              />
            </div>
          </StepContent>
        </TwoStepForm>
      </form>
    </FormProvider>
  );
}
