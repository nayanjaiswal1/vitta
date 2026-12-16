import { toast } from 'sonner';
import { getAxiosErrorMessage } from '@/utils/response';

export function handleMutationError(error: unknown, fallbackMessage: string): void {
  const message = getAxiosErrorMessage(error, fallbackMessage);
  toast.error(message);
}
