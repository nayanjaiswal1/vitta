import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormContext } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { accountsApi, categoriesApi, transactionsApi } from '@services/api';
import { useTags } from '@/features/tags/hooks/useTags';
import { useInvestments } from '@/features/investments/hooks/useInvestments';
import { useLendBorrow } from '@/features/lend-borrow/hooks/useLendBorrow';
import { useGroups } from '@/features/groups/hooks/useGroups';
import { useSharedExpenses } from '@/features/shared-expenses/hooks/useSharedExpenses';
import Modal from '@components/ui/Modal';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { useEntityForm } from '@hooks/useEntityForm';
import { useFormProtection } from '@hooks/useFormProtection';
import { getTransactionFormConfig, TransactionFormData } from '../config/transactionFormConfig';
import { MultiItemTransactionForm } from './MultiItemTransactionForm';
import { SourceLinkSelector } from './SourceLinkSelector';
import { TransactionPaidBySection, TransactionPaidByValue } from './TransactionPaidBySection';
import { extractArrayData } from '@/utils/response';
import { TransactionSuggestions } from './TransactionSuggestions';
import { Checkbox } from '@components/ui/checkbox';
import { Label } from '@components/ui/label';
import { toast } from 'react-hot-toast';
import { Upload, Mail, ExternalLink } from 'lucide-react';
import { useCreateTransaction, useUpdateTransaction } from '../hooks/useTransactionMutations';
import { useCreateCategory } from '../../categories/hooks/useCategoryMutations';
import { useCreateTag } from '../../tags/hooks/useTagMutations';
import { Button } from '@/components/ui/button';

interface TransactionModalProps {
  transaction?: any;
  isOpen: boolean;
  onClose: () => void;
  onImportClick?: () => void;
  defaultAccountId?: string;
}

interface LineItem {
  categoryId: string;
  description: string;
  amount: number;
}

/** Date input + Import button, rendered together in the footer row next to Cancel/Add
 * instead of in the main grid. A plain native date input (no label block) so the whole
 * row stays on one line. Reads the same react-hook-form instance via context —
 * ConfigurableForm wraps everything in a FormProvider. */
function TransactionModalFooterExtras({ onImportClick }: { onImportClick?: () => void }) {
  const { register, formState } = useFormContext<TransactionFormData>();
  const dateError = formState.errors.date;
  return (
    <>
      <input
        {...register('date')}
        type="date"
        aria-label="Date"
        className={`rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 ${
          dateError ? 'border-destructive' : 'border-border'
        } bg-background`}
      />
      {onImportClick && (
        <Button variant="outline" type="button" size="sm" onClick={onImportClick}>
          <Upload className="h-4 w-4" />
          Import
        </Button>
      )}
    </>
  );
}

export default function TransactionModal({
  transaction,
  isOpen,
  onClose,
  onImportClick,
  defaultAccountId,
}: TransactionModalProps) {
  const navigate = useNavigate();
  const [isMultiItem, setIsMultiItem] = useState(false);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [descriptionInput, setDescriptionInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [formValues, setFormValues] = useState<Partial<TransactionFormData>>({});
  const [amountValue, setAmountValue] = useState(0);
  const [paidBy, setPaidBy] = useState<TransactionPaidByValue>({ mode: 'me' });
  // Advanced fields (tags, notes, source linking) start expanded only if the transaction already uses them
  const [showAdvanced, setShowAdvanced] = useState(
    !!(
      transaction?.notes ||
      transaction?.tags?.length ||
      (transaction?.sourceType && transaction.sourceType !== 'manual')
    ),
  );

  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const createCategory = useCreateCategory();
  const createTag = useCreateTag();

  // Form protection to prevent accidental data loss
  const { setIsDirty, checkBeforeClose, reset } = useFormProtection({
    confirmMessage: 'You have unsaved changes. Are you sure you want to close this form?',
  });

  // Load existing line items when editing a transaction
  useEffect(() => {
    if (transaction?.lineItems?.length) {
      setIsMultiItem(true);
      setLineItems(
        transaction.lineItems.map((item: any) => ({
          categoryId: item.categoryId,
          description: item.description,
          amount: Number(item.amount),
        })),
      );
    } else {
      setIsMultiItem(false);
      setLineItems([]);
    }
    setPaidBy({ mode: 'me' });
    setAmountValue(Number(transaction?.amount) || 0);
  }, [transaction, isOpen]);

  // Fetch dropdown data using hooks
  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAll(),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const { data: tags } = useTags();

  // Fetch source data for linking
  const { data: investments } = useInvestments();

  const { data: lendBorrowRecords } = useLendBorrow();

  const { data: groups } = useGroups();

  const { expenses: sharedExpenses } = useSharedExpenses();

  // Handler to create new category
  const handleCreateCategory = async (name: string): Promise<string> => {
    try {
      const response = await createCategory.mutateAsync({
        name,
        type: 'expense',
        color: '#' + Math.floor(Math.random() * 16777215).toString(16),
      });
      return response.id;
    } catch (error) {
      console.error('Failed to create category:', error);
      throw error;
    }
  };

  // Handler to create new tag
  const handleCreateTag = async (name: string): Promise<string> => {
    try {
      const response = await createTag.mutateAsync({
        name,
        color: '#' + Math.floor(Math.random() * 16777215).toString(16),
      });
      return response.id;
    } catch (error) {
      console.error('Failed to create tag:', error);
      throw error;
    }
  };

  // Get form config with dynamic data and create handlers
  const formConfig = getTransactionFormConfig(
    transaction,
    extractArrayData(accounts),
    categories || [],
    tags || [],
    handleCreateCategory,
    handleCreateTag,
    isMultiItem, // Pass multi-item mode to config
    showAdvanced,
    defaultAccountId,
  );

  // Handle suggestion selection
  const handleSelectSuggestion = (suggestion: any) => {
    const suggestedValues: Partial<TransactionFormData> = {
      type: suggestion.type,
      description: suggestion.description,
    };

    if (suggestion.categoryId) suggestedValues.categoryId = suggestion.categoryId;
    if (suggestion.accountId) suggestedValues.accountId = suggestion.accountId;
    if (suggestion.amount) suggestedValues.amount = suggestion.amount;
    if (suggestion.tagIds?.length) suggestedValues.tagIds = suggestion.tagIds;
    if (suggestion.notes) suggestedValues.notes = suggestion.notes;

    setFormValues(suggestedValues);
    setShowSuggestions(false);
    setIsDirty(true);

    toast.success(
      `Applied suggestion: ${suggestion.description}\nBased on ${suggestion.usageCount} previous transaction${suggestion.usageCount > 1 ? 's' : ''}`,
    );
  };

  // Track description changes for suggestions
  const handleDescriptionChange = (value: string) => {
    setDescriptionInput(value);
    setShowSuggestions(value.length >= 2 && !transaction); // Only show for new transactions
  };

  // Validate line items
  const validateLineItems = (): boolean => {
    if (isMultiItem && lineItems.length === 0) {
      toast.error('Please add at least one item');
      return false;
    }

    if (isMultiItem && lineItems.some((item) => !item.categoryId || !item.amount)) {
      toast.error('All items must have a category and amount');
      return false;
    }

    return true;
  };

  const splitAmount = isMultiItem
    ? lineItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
    : amountValue;

  // Use entity form hook with custom submission handler
  const { handleSubmit, isLoading } = useEntityForm<TransactionFormData>({
    api: {
      create: async (data) => {
        if (isMultiItem && !validateLineItems()) {
          throw new Error('Validation failed');
        }
        const payload = isMultiItem
          ? { ...data, lineItems, categoryId: undefined, amount: undefined }
          : data;
        const created = await createTransaction.mutateAsync(payload);
        if (paidBy.mode === 'split' && Object.keys(paidBy.splits || {}).length >= 2) {
          await transactionsApi.splitTransaction(created.id, {
            groupId: paidBy.groupId,
            newGroup: paidBy.newGroup,
            paidByMemberId: paidBy.paidByMemberId,
            splitType: 'equal',
            splits: paidBy.splits,
          });
        }
        return created;
      },
      update: async (id, data) => {
        if (isMultiItem && !validateLineItems()) {
          throw new Error('Validation failed');
        }
        const payload = isMultiItem
          ? {
              ...data,
              version: transaction?.version,
              lineItems,
              categoryId: undefined,
              amount: undefined,
            }
          : { ...data, version: transaction?.version };
        return updateTransaction.mutateAsync({ id: String(id), data: payload });
      },
    },
    queryKey: ['transactions'],
    entityId: transaction?.id,
    onSuccess: () => {
      reset(); // Clear dirty state on successful submit
      onClose();
    },
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formConfig.title || ''}
      description={formConfig.description}
      size="xl"
      onBeforeClose={checkBeforeClose}
    >
      <div className="space-y-4">
        {/* Email Source Info - Show if transaction came from email */}
        {transaction?.source === 'email' && transaction?.metadata && (
          <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-primary mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-primary mb-1">Extracted from Email</h4>
                <div className="text-sm text-primary space-y-1">
                  {transaction.metadata.from && (
                    <p>
                      <span className="font-medium">From:</span> {transaction.metadata.from}
                    </p>
                  )}
                  {transaction.metadata.subject && (
                    <p>
                      <span className="font-medium">Subject:</span> {transaction.metadata.subject}
                    </p>
                  )}
                  {transaction.metadata.merchant && (
                    <p>
                      <span className="font-medium">Merchant:</span> {transaction.metadata.merchant}
                    </p>
                  )}
                  {transaction.metadata.confidence && (
                    <p>
                      <span className="font-medium">Confidence:</span>{' '}
                      {Math.round(transaction.metadata.confidence * 100)}%
                    </p>
                  )}
                </div>
                {transaction.metadata.emailMessageId && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => {
                      navigate(`/email/messages/${transaction.metadata.emailMessageId}`);
                      onClose();
                    }}
                    className="mt-2 h-auto p-0 font-medium"
                  >
                    View original email <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Paid by / split - only offered when creating a new transaction */}
        {!transaction && (
          <TransactionPaidBySection
            amount={splitAmount}
            description={descriptionInput}
            onChange={setPaidBy}
          />
        )}

        {/* Advanced options toggle - tags, notes, source linking */}
        {!showAdvanced && (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => setShowAdvanced(true)}
            className="h-auto p-0 font-medium"
          >
            + Add tags, notes, or link to a source
          </Button>
        )}

        {/* Suggestions container */}
        <div className="relative">
          <ConfigurableForm
            {...({
              config: formConfig,
              onSubmit: handleSubmit,
              isLoading,
              onCancel: onClose,
              submitLabel: transaction ? 'Update Transaction' : 'Add Transaction',
              onDirtyChange: setIsDirty,
              initialValues: formValues,
              onFieldChange: (fieldName: string, value: unknown) => {
                if (fieldName === 'description') {
                  handleDescriptionChange(value as string);
                }
                if (fieldName === 'amount') {
                  setAmountValue(Number(value) || 0);
                }
              },
            } as any)}
            footerLeft={
              <TransactionModalFooterExtras
                onImportClick={
                  !transaction && onImportClick
                    ? () => {
                        onClose();
                        onImportClick();
                      }
                    : undefined
                }
              />
            }
            renderFieldExtra={(fieldName) => {
              if (fieldName === 'description' && showSuggestions && !transaction) {
                return (
                  <TransactionSuggestions
                    description={descriptionInput}
                    onSelectSuggestion={handleSelectSuggestion}
                    onClose={() => setShowSuggestions(false)}
                    categories={categories || []}
                    accounts={accounts || []}
                  />
                );
              }
              if (fieldName === 'sourceType') {
                return (
                  <SourceLinkSelector
                    investments={investments || []}
                    lendBorrowRecords={lendBorrowRecords || []}
                    groups={groups || []}
                    sharedExpenses={sharedExpenses || []}
                  />
                );
              }
              return null;
            }}
          >
            {/* Multi-item toggle */}
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg border">
              <Checkbox
                id="multi-item-toggle"
                checked={isMultiItem}
                onCheckedChange={(checked) => {
                  setIsMultiItem(!!checked);
                  if (checked && lineItems.length === 0) {
                    // Initialize with one empty item
                    setLineItems([{ categoryId: '', description: '', amount: 0 }]);
                  }
                }}
              />
              <Label htmlFor="multi-item-toggle" className="cursor-pointer">
                Multiple items with different categories
              </Label>
            </div>

            {/* Multi-item form */}
            {isMultiItem && (
              <div className="space-y-4">
                <MultiItemTransactionForm
                  categories={categories || []}
                  value={lineItems}
                  onChange={setLineItems}
                />
              </div>
            )}
          </ConfigurableForm>
        </div>
      </div>
    </Modal>
  );
}
