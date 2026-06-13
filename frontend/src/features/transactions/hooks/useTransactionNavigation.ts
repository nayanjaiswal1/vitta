import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { transactionsApi } from '@/services/api';
import { LinkIcon } from 'lucide-react';
import type { TransactionSourceData } from '@/types/transaction.types';
import { TransactionSourceTypeEnum } from '@/types/transaction.types';

// Re-export for backward compatibility
export { TransactionSourceTypeEnum as TransactionSourceType };
export type { TransactionSourceData as TransactionSource };

export function useTransactionNavigation() {
  const navigate = useNavigate();

  const handleTransactionClick = async (transactionId: string, fallbackCallback?: () => void) => {
    try {
      const source: TransactionSourceData = await transactionsApi.getSource(transactionId);

      if (
        !source.sourceType ||
        source.sourceType === TransactionSourceTypeEnum.MANUAL ||
        !source.navigationUrl
      ) {
        // No source or manual transaction - use fallback (open detail modal)
        if (fallbackCallback) {
          fallbackCallback();
        }
        return;
      }

      // Navigate to source
      navigate(source.navigationUrl);
    } catch (error) {
      console.error('Failed to get transaction source:', error);
      // Fallback to modal on error
      if (fallbackCallback) {
        fallbackCallback();
      }
    }
  };

  const getSourceIndicator = (transaction: any): boolean => {
    // Returns true if transaction has a navigable source
    return (
      transaction.sourceType &&
      transaction.sourceType !== TransactionSourceTypeEnum.MANUAL &&
      transaction.sourceId !== null
    );
  };

  return {
    handleTransactionClick,
    getSourceIndicator,
    TransactionSourceType: TransactionSourceTypeEnum,
  };
}

// Hook to fetch transaction source (for display purposes)
export function useTransactionSource(transactionId: string | undefined) {
  return useQuery<TransactionSourceData>({
    queryKey: ['transaction-source', transactionId],
    queryFn: () => transactionsApi.getSource(transactionId!),
    enabled: !!transactionId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
}
