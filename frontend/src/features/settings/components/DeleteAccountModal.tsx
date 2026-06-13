import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, AlertTriangle } from 'lucide-react';
import { gdprApi } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required'),
  confirmText: z.string().refine((val) => val === 'DELETE', {
    message: 'Please type DELETE to confirm',
  }),
});

type DeleteAccountFormData = z.infer<typeof deleteAccountSchema>;

export default function DeleteAccountModal({ isOpen, onClose }: DeleteAccountModalProps) {
  const [step, setStep] = useState(1);
  const [isDeleting, setIsDeleting] = useState(false);
  const { logout } = useAuthStore();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DeleteAccountFormData>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: {
      password: '',
      confirmText: '',
    },
  });

  const onSubmit = async (data: DeleteAccountFormData) => {
    setIsDeleting(true);

    try {
      await gdprApi.deleteAccount(data.password);

      queryClient.clear();

      localStorage.clear();
      sessionStorage.clear();

      logout();

      toast.success('Account successfully deleted');

      window.location.href = '/goodbye';
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete account');
      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    if (isDeleting) return;
    setStep(1);
    reset();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="relative w-full max-w-lg rounded-lg bg-card shadow-xl">
        {!isDeleting && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="absolute right-4 top-4"
          >
            <X className="h-5 w-5" />
          </Button>
        )}

        <div className="px-5 pt-4 pb-2 border-b border-border flex items-center space-x-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="h-6 w-6 text-destructive" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Delete Account</h2>
        </div>

        {step === 1 && (
          <div className="px-5 pt-4 pb-4 space-y-4">
            <div className="rounded-lg bg-destructive/10 p-4">
              <h3 className="mb-2 font-semibold text-destructive">
                Warning: This action is permanent and cannot be undone!
              </h3>
              <p className="text-sm text-destructive">
                All your data will be permanently deleted, including:
              </p>
            </div>

            <ul className="space-y-2 text-sm text-foreground">
              <li className="flex items-center space-x-2">
                <span className="text-destructive">✗</span>
                <span>All your transactions and financial records</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="text-destructive">✗</span>
                <span>All your accounts and balances</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="text-destructive">✗</span>
                <span>All your budgets and financial goals</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="text-destructive">✗</span>
                <span>All your investments and portfolio data</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="text-destructive">✗</span>
                <span>Your membership in all groups (you&apos;ll be removed)</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="text-destructive">✗</span>
                <span>All your personal data and preferences</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="text-destructive">✗</span>
                <span>All your custom categories and tags</span>
              </li>
            </ul>

            <div className="mt-6 flex justify-end space-x-3">
              <Button
                onClick={handleClose}
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                onClick={() => setStep(2)}
                variant="destructive"
              >
                Continue
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5">
            <p className="text-sm text-foreground">
              Please enter your password to confirm account deletion:
            </p>

            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Password</label>
              <input
                type="password"
                {...register('password')}
                className="w-full rounded-lg border border-border px-4 py-2 focus:border-destructive focus:outline-none focus:ring-2 focus:ring-destructive"
                placeholder="Enter your password"
                disabled={isDeleting}
              />
              {errors.password && (
                <p className="mt-1 text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <Button
                type="button"
                onClick={() => setStep(1)}
                disabled={isDeleting}
                variant="outline"
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={isDeleting}
                variant="destructive"
              >
                Continue
              </Button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div className="space-y-4 p-5">
            <div className="rounded-lg bg-destructive/10 p-4">
              <h3 className="mb-2 font-semibold text-destructive">Final Step</h3>
              <p className="text-sm text-destructive">
                To confirm deletion, please type <strong>DELETE</strong> in the box below:
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)}>
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">
                  Type DELETE to confirm
                </label>
                <input
                  type="text"
                  {...register('confirmText')}
                  className="w-full rounded-lg border border-border px-4 py-2 focus:border-destructive focus:outline-none focus:ring-2 focus:ring-destructive"
                  placeholder="DELETE"
                  disabled={isDeleting}
                />
                {errors.confirmText && (
                  <p className="mt-1 text-sm text-destructive">{errors.confirmText.message}</p>
                )}
              </div>

              <div className="rounded-lg bg-warning/10 p-3 mt-4">
                <p className="text-xs text-warning">
                  After deletion, you can create a new account if you change your mind, but your
                  previous data cannot be recovered.
                </p>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <Button
                  type="button"
                  onClick={() => setStep(2)}
                  disabled={isDeleting}
                  variant="outline"
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={isDeleting}
                  variant="destructive"
                >
                  {isDeleting ? 'Deleting...' : 'Delete My Account'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
