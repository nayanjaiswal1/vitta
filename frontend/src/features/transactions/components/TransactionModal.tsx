import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormContext } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { accountsApi, categoriesApi, transactionsApi } from '@services/api';
import { SUPPORTED_CURRENCIES } from '@/stores/preferencesStore';
import { useTags } from '@/features/tags/hooks/useTags';
import { useInvestments } from '@/features/investments/hooks/useInvestments';
import { useGroups } from '@/features/groups/hooks/useGroups';
import { useSharedExpenses } from '@/features/shared-expenses/hooks/useSharedExpenses';
import Modal from '@components/ui/Modal';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@components/ui/dropdown-menu';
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
import { toast } from 'sonner';
import { Upload, Mail, ExternalLink, Tag, Wallet, ArrowRight } from 'lucide-react';
import { Tabs } from '@components/tabs';
import { format } from 'date-fns';
import { useCreateTransaction, useUpdateTransaction } from '../hooks/useTransactionMutations';
import { getCategoryIcon } from '../utils/transactionIcons';
import { kindToApi, TRANSACTION_KIND_LABELS, TransactionKind } from '../utils/transactionKind';
import { useCreateCategory } from '../../categories/hooks/useCategoryMutations';
import { useCreateTag } from '../../tags/hooks/useTagMutations';
import { Button } from '@/design-system';
import { DatePicker } from '@/components/ui/date-picker';

interface TransactionModalProps {
  transaction?: any;
  isOpen: boolean;
  onClose: () => void;
  onImportClick?: () => void;
  defaultAccountId?: string;
  /** Starting values for a new transaction, e.g. a refund against a purchase. */
  prefill?: Partial<TransactionFormData>;
}

const KIND_HINTS: Partial<Record<TransactionKind, string>> = {
  transfer:
    'Money moving between your own accounts, like paying a credit card bill from your bank. Counts as neither spending nor income.',
  refund:
    "Cashback or a refund on a purchase. Pick the purchase's category so it lowers that spending instead of counting as income.",
  settlement:
    'Money lent to, repaid to or received from a person. Counts as neither spending nor income. Split it with them to track who owes whom.',
};

/** Form values → API payload: a refund becomes a negative expense; only transfers keep a destination. */
function toApiPayload(data: TransactionFormData, isMultiItem: boolean, received = false) {
  const { type, transferToAccountId, refundOfTransactionId, ...rest } = data;
  if (isMultiItem) return { ...rest, type: type === 'income' ? 'income' : 'expense' };
  return {
    ...rest,
    ...kindToApi(type, Number(data.amount) || 0, received),
    transferToAccountId: type === 'transfer' ? transferToAccountId : null,
    // The purchase this cashback belongs to; the server drops the link if it's no longer a refund.
    ...(type === 'refund' && refundOfTransactionId && { refundOfTransactionId }),
  };
}

interface LineItem {
  categoryId: string;
  description: string;
  amount: number;
}

const CURRENCY_OPTIONS = Object.values(SUPPORTED_CURRENCIES).map((c) => ({
  value: c.code,
  label: `${c.symbol} ${c.code}`,
}));

/** Mini calendar-page icon that shows the actual selected day (month strip + big day
 * number), instead of a generic calendar glyph — same idea as a phone's Calendar app icon. */
function CalendarDateIcon({ date }: { date: string }) {
  const d = date ? new Date(date) : new Date();
  return (
    <div className="flex h-12 w-12 flex-col overflow-hidden rounded-xl border border-border">
      <div className="bg-primary py-1 text-center text-xs font-bold leading-none tracking-wide text-primary-foreground">
        {format(d, 'MMM').toUpperCase()}
      </div>
      <div className="flex flex-1 items-center justify-center text-lg font-bold leading-none text-foreground">
        {format(d, 'd')}
      </div>
    </div>
  );
}

/** Import button, rendered in the footer row next to Cancel/Add. The date picker itself
 * lives in the amount row now (see TransactionQuickFields). */
function TransactionModalFooterExtras({ onImportClick }: { onImportClick?: () => void }) {
  if (!onImportClick) return null;
  return (
    <Button variant="outline" type="button" size="sm" onClick={onImportClick}>
      <Upload className="h-4 w-4" />
      Import
    </Button>
  );
}

/** Icon-square picker: an icon button that opens a proper styled dropdown menu (not a
 * native `<select>`, whose OS-rendered option list ignores our padding/spacing). */
function IconSquarePicker({
  icon: Icon,
  color,
  label,
  value,
  onChange,
  options,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; color?: string; icon?: string; iconUrl?: string }[];
}) {
  const selected = options.find((o) => o.value === value);
  const SelectedIcon = (selected?.icon && getCategoryIcon(selected.icon)) || Icon;
  return (
    <div className="flex flex-col items-center gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={label}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted"
            style={
              selected?.color || color
                ? { backgroundColor: `${selected?.color || color}22` }
                : undefined
            }
          >
            {selected?.iconUrl ? (
              <img src={selected.iconUrl} alt="" className="h-6 w-6 object-contain" />
            ) : (
              <SelectedIcon
                className="h-5 w-5 text-muted-foreground"
                style={selected?.color || color ? { color: selected?.color || color } : undefined}
              />
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
          <DropdownMenuItem onSelect={() => onChange('')}>{label}</DropdownMenuItem>
          {options.map((o) => (
            <DropdownMenuItem key={o.value} onSelect={() => onChange(o.value)}>
              {o.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="max-w-[56px] truncate text-xs text-muted-foreground">
        {selected?.label || label}
      </span>
    </div>
  );
}

/** Splitwise-style compact fields for the primary description/category/amount/account
 * inputs — icon-square pickers next to underlined inputs, matching the reference mock.
 * Reads/writes the same react-hook-form instance ConfigurableForm creates, via context
 * (rendered as ConfigurableForm's `childrenBefore`, inside its FormProvider).
 * ponytail: category/account pickers only list existing options, no inline "create new"
 * here — that still works via the Categories/Accounts pages. Add inline create if asked. */
function TransactionQuickFields({
  categories,
  accounts,
  onDescriptionChange,
  descriptionSuggestions,
}: {
  categories: { value: string; label: string; color?: string; icon?: string; iconUrl?: string }[];
  accounts: { value: string; label: string; currency?: string }[];
  onDescriptionChange?: (value: string) => void;
  descriptionSuggestions?: React.ReactNode;
}) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<TransactionFormData>();
  const descriptionField = register('description');
  const categoryId = watch('categoryId');
  const accountId = watch('accountId');
  const transferToAccountId = watch('transferToAccountId');
  const type = watch('type');
  const currency = watch('currency');
  const dateValue = watch('date');
  const isTransfer = type === 'transfer';
  const currencySymbol = (currency && SUPPORTED_CURRENCIES[currency]?.symbol) || '';

  const handleAccountChange = (id: string) => {
    setValue('accountId', id, { shouldDirty: true, shouldValidate: true });
    const account = accounts.find((a) => a.value === id);
    if (account?.currency) {
      setValue('currency', account.currency, { shouldDirty: true });
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Tabs
          tabs={(Object.keys(TRANSACTION_KIND_LABELS) as TransactionKind[]).map((kind) => ({
            id: kind,
            label: TRANSACTION_KIND_LABELS[kind],
          }))}
          activeTab={type}
          onTabChange={(kind) =>
            setValue('type', kind as TransactionKind, { shouldDirty: true, shouldValidate: true })
          }
          variant="pills"
          fullWidth
        />
        {KIND_HINTS[type] && <p className="text-xs text-muted-foreground">{KIND_HINTS[type]}</p>}
      </div>
      <div className="flex items-center gap-3">
        <IconSquarePicker
          icon={Tag}
          label="Category"
          value={categoryId || ''}
          onChange={(v) => setValue('categoryId', v, { shouldDirty: true, shouldValidate: true })}
          options={categories}
        />
        <div className="relative flex-1">
          <input
            aria-label="Description"
            {...descriptionField}
            onChange={(e) => {
              descriptionField.onChange(e);
              onDescriptionChange?.(e.target.value);
            }}
            placeholder="Enter a description"
            className="w-full border-0 border-b border-border bg-transparent pb-2 text-lg placeholder:text-muted-foreground focus:outline-none focus:border-primary"
          />
          {descriptionSuggestions}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <IconSquarePicker
          icon={Wallet}
          label={isTransfer ? 'From' : 'Account'}
          value={accountId || ''}
          onChange={handleAccountChange}
          options={accounts}
        />
        <div className="relative flex-1">
          <div className="absolute left-0 bottom-1.5 flex h-7 w-8 items-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Currency"
                  className="text-lg text-muted-foreground"
                >
                  {currencySymbol}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
                {CURRENCY_OPTIONS.map((o) => (
                  <DropdownMenuItem
                    key={o.value}
                    onSelect={() => setValue('currency', o.value, { shouldDirty: true })}
                  >
                    {o.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <input
            aria-label="Amount"
            {...register('amount', { valueAsNumber: true })}
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            className="w-full border-0 border-b border-border bg-transparent pb-2 pl-6 text-2xl placeholder:text-muted-foreground focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </div>
        <div
          className="relative overflow-hidden"
          title={dateValue ? format(new Date(dateValue), 'MMM d, yyyy') : undefined}
        >
          <CalendarDateIcon date={dateValue} />
          <DatePicker
            value={dateValue}
            onChange={(value) =>
              setValue('date', value, { shouldDirty: true, shouldValidate: true })
            }
            aria-label="Date"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
      </div>
      {isTransfer && (
        <div className="flex items-center gap-3">
          <IconSquarePicker
            icon={Wallet}
            label="To"
            value={transferToAccountId || ''}
            onChange={(id) =>
              setValue('transferToAccountId', id, { shouldDirty: true, shouldValidate: true })
            }
            options={accounts.filter((a) => a.value !== accountId)}
          />
          <div className="min-w-0 flex-1 text-sm">
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <ArrowRight className="h-4 w-4" />
              {accounts.find((a) => a.value === transferToAccountId)?.label ??
                'Choose the account the money goes to'}
            </p>
            {errors.transferToAccountId?.message && (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.transferToAccountId.message}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TransactionModal({
  transaction,
  isOpen,
  onClose,
  onImportClick,
  defaultAccountId,
  prefill,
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
    setAmountValue(Math.abs(Number(transaction?.amount)) || 0);
    setDescriptionInput('');
    setShowSuggestions(false);
    // Reset on every open and close, so a cancelled form never reopens pre-filled.
    setFormValues(isOpen && !transaction && prefill ? prefill : {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- prefill is read once per open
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
    // Only for new transactions, and not for the text a suggestion or prefill just filled in.
    setShowSuggestions(value.length >= 2 && !transaction && value !== formValues.description);
  };

  // Validate line items
  const validateLineItems = (): boolean => {
    if (isMultiItem && lineItems.length === 0) {
      toast.error('Please add at least one item');
      return false;
    }

    if (isMultiItem && lineItems.some((item) => !item.categoryId)) {
      toast.error('Choose a category for every item');
      return false;
    }

    if (isMultiItem && lineItems.some((item) => !(item.amount > 0))) {
      toast.error('Enter an amount greater than 0 for every item');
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
          ? { ...toApiPayload(data, true), lineItems, categoryId: undefined, amount: undefined }
          : toApiPayload(data, false);
        const created = await createTransaction.mutateAsync(payload);
        if (
          data.type === 'expense' &&
          paidBy.mode === 'split' &&
          Object.keys(paidBy.splits || {}).length >= 2
        ) {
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
              ...toApiPayload(data, true),
              version: transaction?.version,
              lineItems,
              categoryId: undefined,
              amount: undefined,
            }
          : {
              ...toApiPayload(
                data,
                false,
                transaction?.type === 'settlement' && Number(transaction.amount) < 0,
              ),
              version: transaction?.version,
            };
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
            // useForm reads defaultValues once; remount when the saved row changes so a
            // refetch after an edit shows the new values instead of the cached ones.
            key={transaction ? `${transaction.id}:${transaction.version}` : 'new'}
            {...({
              config: formConfig,
              onSubmit: handleSubmit,
              isLoading,
              onCancel: onClose,
              submitLabel: transaction ? 'Update Transaction' : 'Add Transaction',
              onDirtyChange: setIsDirty,
              initialValues: formValues,
              childrenBefore: !isMultiItem && (
                <TransactionQuickFields
                  categories={(categories || []).map((c: any) => ({
                    value: c.id,
                    label: c.name,
                    color: c.color,
                    icon: c.icon,
                    iconUrl: c.iconUrl,
                  }))}
                  accounts={extractArrayData(accounts).map((a: any) => ({
                    value: a.id,
                    label: a.name,
                    currency: a.currency,
                  }))}
                  onDescriptionChange={handleDescriptionChange}
                  descriptionSuggestions={
                    showSuggestions &&
                    !transaction && (
                      <TransactionSuggestions
                        description={descriptionInput}
                        onSelectSuggestion={handleSelectSuggestion}
                        onClose={() => setShowSuggestions(false)}
                        categories={categories || []}
                        accounts={accounts || []}
                      />
                    )
                  }
                />
              ),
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
              if (fieldName === 'sourceType') {
                return (
                  <SourceLinkSelector
                    investments={investments || []}
                    groups={groups || []}
                    sharedExpenses={sharedExpenses || []}
                  />
                );
              }
              return null;
            }}
          >
            {/* Multi-item toggle — collapsed to a link until opted into, same pattern as the
                advanced-options toggle above */}
            {!isMultiItem ? (
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => {
                  setIsMultiItem(true);
                  setLineItems([{ categoryId: '', description: '', amount: 0 }]);
                }}
                className="h-auto p-0 font-medium"
              >
                + Split into multiple items
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="multi-item-toggle"
                    checked={isMultiItem}
                    onCheckedChange={(checked) => setIsMultiItem(!!checked)}
                  />
                  <Label htmlFor="multi-item-toggle" className="cursor-pointer">
                    Multiple items with different categories
                  </Label>
                </div>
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
