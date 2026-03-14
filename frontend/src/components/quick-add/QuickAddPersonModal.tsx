import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi, lendBorrowApi } from '@services/api';
import { X, User, Mail, Phone, DollarSign, Zap } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

interface QuickAddPersonModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'lend' | 'borrow' | 'group-expense';
}

const quickAddPersonSchema = z.object({
  personName: z.string().min(1, 'Name is required'),
  personEmail: z.string().email('Invalid email').optional().or(z.literal('')),
  personPhone: z.string().optional(),
  amount: z.string().min(1, 'Amount is required'),
  description: z.string().optional(),
});

type QuickAddFormData = z.infer<typeof quickAddPersonSchema>;

export function QuickAddPersonModal({ isOpen, onClose, mode }: QuickAddPersonModalProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const [step, setStep] = useState<'person' | 'amount'>('person');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<QuickAddFormData>({
    resolver: zodResolver(quickAddPersonSchema),
    defaultValues: {
      personName: '',
      personEmail: '',
      personPhone: '',
      amount: '',
      description: '',
    },
  });

  const personName = watch('personName');
  const amount = watch('amount');
  const description = watch('description');
  const personEmail = watch('personEmail');
  const personPhone = watch('personPhone');

  const createLendBorrowMutation = useMutation({
    mutationFn: lendBorrowApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lend-borrow'] });
      toast.success(`${mode === 'lend' ? 'Lend' : 'Borrow'} record created successfully`);
      handleClose();
    },
  });

  const createGroupWithExpenseMutation = useMutation({
    mutationFn: async (data: QuickAddFormData) => {
      const response = await groupsApi.create({
        name: `${data.personName}`,
        description: `Quick group with ${data.personName}`,
        currency: 'USD',
      });

      const groupId = response.id;

      await groupsApi.addMember(groupId, {
        isExternalContact: true,
        externalName: data.personName,
        externalEmail: data.personEmail,
        externalPhone: data.personPhone,
        role: 'member',
      });

      const group = await groupsApi.getOne(groupId);
      const externalMember = group.members?.find((m: any) => m.isExternalContact);
      const currentMember = group.members?.find((m: any) => !m.isExternalContact);

      await groupsApi.createExpense(groupId, {
        description: data.description || 'Quick expense',
        amount: parseFloat(data.amount),
        date: new Date().toISOString().split('T')[0],
        paidBy: currentMember?.userId || currentMember?.id,
        splitType: 'equal',
        splits: {
          [currentMember?.userId || currentMember?.id]: parseFloat(data.amount) / 2,
          [externalMember?.id]: parseFloat(data.amount) / 2,
        },
      });

      return { groupId };
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success('Group created and expense added!');
      navigate(`/groups/${response.groupId}`);
      handleClose();
    },
  });

  const handleClose = () => {
    setStep('person');
    reset();
    onClose();
  };

  const handleNext = () => {
    if (!personName.trim()) {
      toast.error('Please enter a name');
      return;
    }
    setStep('amount');
  };

  const onSubmit = (data: QuickAddFormData) => {
    if (!data.amount || parseFloat(data.amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (mode === 'lend' || mode === 'borrow') {
      createLendBorrowMutation.mutate({
        type: mode,
        personName: data.personName,
        personEmail: data.personEmail || undefined,
        personPhone: data.personPhone || undefined,
        amount: parseFloat(data.amount),
        description: data.description || `Quick ${mode}`,
        date: new Date().toISOString().split('T')[0],
        status: 'pending',
      });
    } else {
      createGroupWithExpenseMutation.mutate({
        personName: data.personName,
        personEmail: data.personEmail || undefined,
        personPhone: data.personPhone || undefined,
        amount: data.amount,
        description: data.description || 'Quick expense',
        paidBy: currentUser?.id,
        currentUserId: currentUser?.id,
      } as any);
    }
  };

  const presets = [10, 20, 50, 100, 200, 500];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 pt-4 pb-2">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-warning" />
            <h2 className="text-lg font-semibold text-muted">
              Quick Add {mode === 'lend' ? 'Lend' : mode === 'borrow' ? 'Borrow' : 'Expense'}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="rounded-lg p-1 text-muted hover:bg-muted/10 hover:text-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pt-4 pb-4">
          <div className="mb-6 flex items-center justify-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                step === 'person' ? 'bg-primary/10 text-white' : 'bg-success/10 text-white'
              }`}
            >
              1
            </div>
            <div className={`h-1 w-16 ${step === 'amount' ? 'bg-primary/10' : 'bg-muted/10'}`} />
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                step === 'amount' ? 'bg-primary/10 text-white' : 'bg-muted/10 text-muted'
              }`}
            >
              2
            </div>
          </div>

          {step === 'person' && (
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Name <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    {...register('personName', { required: true })}
                    placeholder="Friend's name"
                    className="w-full rounded-lg border border-border py-2 pl-10 pr-4 focus:border-primary/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    autoFocus
                  />
                </div>
                {errors.personName && (
                  <p className="mt-1 text-sm text-destructive">{errors.personName.message}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Email (optional)
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                  <input
                    type="email"
                    {...register('personEmail')}
                    placeholder="email@example.com"
                    className="w-full rounded-lg border border-border py-2 pl-10 pr-4 focus:border-primary/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                {errors.personEmail && (
                  <p className="mt-1 text-sm text-destructive">{errors.personEmail.message}</p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Phone (optional)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                  <input
                    type="tel"
                    {...register('personPhone')}
                    placeholder="+1 234 567 8900"
                    className="w-full rounded-lg border border-border py-2 pl-10 pr-4 focus:border-primary/20 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <button
                onClick={handleNext}
                className="w-full rounded-lg bg-primary/10 px-4 py-3 font-medium text-white hover:bg-primary/10"
              >
                Next: Add Amount
              </button>
            </div>
          )}

          {step === 'amount' && (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Amount <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                  <input
                    type="number"
                    step="0.01"
                    {...register('amount')}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-border py-3 pl-10 pr-4 text-2xl font-semibold focus:border-primary/20 focus:outline-none focus:ring-2 focus:ring-primary"
                    autoFocus
                  />
                </div>
                {errors.amount && (
                  <p className="mt-1 text-sm text-destructive">{errors.amount.message}</p>
                )}

                <div className="mt-2 flex flex-wrap gap-2">
                  {presets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setValue('amount', preset.toString())}
                      className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-muted hover:bg-muted/10"
                    >
                      ${preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Description (optional)
                </label>
                <input
                  type="text"
                  {...register('description')}
                  placeholder="What's this for?"
                  className="w-full rounded-lg border border-border px-3 py-2 focus:border-primary/20 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('person')}
                  className="flex-1 rounded-lg border border-border bg-white px-4 py-2 font-medium text-muted hover:bg-muted/10"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={
                    createLendBorrowMutation.isPending || createGroupWithExpenseMutation.isPending
                  }
                  className="flex-1 rounded-lg bg-primary/10 px-4 py-2 font-medium text-white hover:bg-primary/10 disabled:opacity-50"
                >
                  {createLendBorrowMutation.isPending || createGroupWithExpenseMutation.isPending
                    ? 'Creating...'
                    : 'Create'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
