import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  accountsApi,
  categoriesApi,
  tagsApi,
  transactionsApi,
  investmentsApi,
  lendBorrowApi,
  groupsApi,
  sharedExpensesApi,
} from '@services/api';
import Modal from '@components/ui/Modal';
import { ConfigurableForm } from '@components/form/ConfigurableForm';
import { useEntityForm } from '@hooks/useEntityForm';
import { useFormProtection } from '@hooks/useFormProtection';
import { getTransactionFormConfig, TransactionFormData } from '../config/transactionFormConfig';
import { MultiItemTransactionForm } from './MultiItemTransactionForm';
import { SourceLinkSelector } from './SourceLinkSelector';
import { extractArrayData } from '@/utils/response';
import { TransactionSuggestions } from './TransactionSuggestions';
import { Checkbox } from '@components/ui/checkbox';
import { Label } from '@components/ui/label';
import { toast } from 'sonner';
import { Upload, Mail, ExternalLink } from 'lucide-react';

interface TransactionModalProps {
  transaction?: any;
  isOpen: boolean;
  onClose: () => void;
  onImportClick?: () => void;
}

interface LineItem {
  categoryId: string;
  description: string;
  amount: number;
}

export default function TransactionModal({
  transaction,
  isOpen,
  onClose,
  onImportClick,
}: TransactionModalProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [isMultiItem, setIsMultiItem] = useState(false);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [descriptionInput, setDescriptionInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [formValues, setFormValues] = useState<Partial<TransactionFormData>>({});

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
  }, [transaction]);

  // Fetch dropdown data using hooks
  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: accountsApi.getAll,
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const { data: tags } = useQuery({
    queryKey: ['tags'],
    queryFn: tagsApi.getAll,
  });

  // Fetch source data for linking
  const { data: investments } = useQuery({
    queryKey: ['investments'],
    queryFn: investmentsApi.getAll,
  });

  const { data: lendBorrowRecords } = useQuery({
    queryKey: ['lend-borrow'],
    queryFn: () => lendBorrowApi.getAll(),
  });

  const { data: groups } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.getAll,
  });

  const { data: sharedExpenses } = useQuery({
    queryKey: ['shared-expenses'],
    queryFn: () => sharedExpensesApi.getAll(),
  });

  // Handler to create new category
  const handleCreateCategory = async (name: string): Promise<string> => {
    try {
      const response = await categoriesApi.create({
        name,
        type: 'expense', // Default to expense, user can change later
        color: '#' + Math.floor(Math.random() * 16777215).toString(16), // Random color
      });
      // Invalidate categories query to refetch
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      return response.id;
    } catch (error) {
      console.error('Failed to create category:', error);
      throw error;
    }
  };

  // Handler to create new tag
  const handleCreateTag = async (name: string): Promise<string> => {
    try {
      const response = await tagsApi.create({
        name,
        color: '#' + Math.floor(Math.random() * 16777215).toString(16), // Random color
      });
      // Invalidate tags query to refetch
      queryClient.invalidateQueries({ queryKey: ['tags'] });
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
    investments || [],
    lendBorrowRecords || [],
    groups || [],
    sharedExpenses || [],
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

    toast.success(`Applied suggestion: ${suggestion.description}`, {
      description: `Based on ${suggestion.usageCount} previous transaction${suggestion.usageCount > 1 ? 's' : ''}`,
    });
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
        return transactionsApi.create(payload);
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
        return transactionsApi.update(String(id), payload);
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
                  <button
                    onClick={() => {
                      navigate(`/email/messages/${transaction.metadata.emailMessageId}`);
                      onClose();
                    }}
                    className="mt-2 text-sm text-primary hover:text-primary font-medium flex items-center gap-1"
                  >
                    View original email <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Import from File button - Only show when creating new transaction */}
        {!transaction && onImportClick && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                onClose();
                onImportClick();
              }}
              className="btn-outline flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              Import from File
            </button>
          </div>
        )}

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

        {/* Multi-item form or standard form */}
        {isMultiItem ? (
          <div className="space-y-4">
            <MultiItemTransactionForm
              categories={categories || []}
              value={lineItems}
              onChange={setLineItems}
            />
          </div>
        ) : null}

        {/* Suggestions container */}
        <div className="relative">
          <ConfigurableForm
            config={formConfig}
            onSubmit={handleSubmit}
            isLoading={isLoading}
            onCancel={onClose}
            submitLabel={transaction ? 'Update Transaction' : 'Add Transaction'}
            onDirtyChange={setIsDirty}
            initialValues={formValues}
            onFieldChange={(fieldName, value) => {
              if (fieldName === 'description') {
                handleDescriptionChange(value as string);
              }
            }}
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
          />
        </div>
      </div>
    </Modal>
  );
}
