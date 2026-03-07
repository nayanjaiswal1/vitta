import { useState, useRef, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Tag,
  Users,
  UserPlus,
  Wallet,
  ChevronDown,
  Check,
  Loader2,
  ArrowRightLeft,
} from 'lucide-react';
import { groupsApi, lendBorrowApi, transactionsApi, categoriesApi } from '@services/api';
import { toast } from 'react-hot-toast';

interface QuickMarkDropdownProps {
  transaction: {
    id: string;
    version?: number;
    description: string;
    amount: number;
    type: 'income' | 'expense';
    categoryId?: string;
    sourceType?: string;
    sourceId?: string;
  };
  onSuccess?: () => void;
  variant?: 'button' | 'icon';
}

export function QuickMarkDropdown({
  transaction,
  onSuccess,
  variant = 'button',
}: QuickMarkDropdownProps) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch data for quick actions
  const { data: groups } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.getAll,
    enabled: isOpen,
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
    enabled: isOpen && activeSection === 'category',
  });

  // Add to group expense mutation
  const addToGroupMutation = useMutation({
    mutationFn: async ({ groupId }: { groupId: string }) => {
      return groupsApi.createExpense(groupId, {
        description: transaction.description,
        amount: Math.abs(transaction.amount),
        date: new Date().toISOString().split('T')[0],
        splitType: 'equal',
        linkedTransactionId: transaction.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Added to group expense');
      setIsOpen(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add to group');
    },
  });

  // Create lend/borrow record mutation
  const createLendBorrowMutation = useMutation({
    mutationFn: async ({ type }: { type: 'lend' | 'borrow' }) => {
      return lendBorrowApi.create({
        type,
        amount: Math.abs(transaction.amount),
        description: transaction.description,
        date: new Date().toISOString().split('T')[0],
        linkedTransactionId: transaction.id,
      });
    },
    onSuccess: (_, { type }) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['lend-borrow'] });
      toast.success(`Marked as ${type}`);
      setIsOpen(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create record');
    },
  });

  // Update category mutation
  const updateCategoryMutation = useMutation({
    mutationFn: async ({ categoryId }: { categoryId: string }) => {
      return transactionsApi.update(transaction.id, {
        categoryId,
        version: transaction.version,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Category updated');
      setIsOpen(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update category');
    },
  });

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveSection(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isLoading =
    addToGroupMutation.isPending ||
    createLendBorrowMutation.isPending ||
    updateCategoryMutation.isPending;

  const isAlreadyLinked = transaction.sourceType && transaction.sourceType !== 'manual';

  return (
    <div ref={dropdownRef} className="relative">
      {/* Trigger Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
          setActiveSection(null);
        }}
        disabled={isLoading}
        className={
          variant === 'icon'
            ? 'flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-gray-100 hover:text-foreground'
            : 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-gray-100'
        }
        title="Quick mark"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            <Tag className="h-4 w-4" />
            {variant === 'button' && (
              <>
                <span>Mark</span>
                <ChevronDown className="h-3 w-3" />
              </>
            )}
          </>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-1 w-64 rounded-lg border border-border bg-white py-1 shadow-card-hover">
          {isAlreadyLinked ? (
            <div className="px-4 py-3 text-center text-sm text-muted-foreground">
              <Check className="mx-auto mb-1 h-5 w-5 text-green-500" />
              Already linked to {transaction.sourceType}
            </div>
          ) : (
            <>
              {/* Add to Group */}
              <div className="border-b border-gray-100">
                <button
                  onClick={() => setActiveSection(activeSection === 'group' ? null : 'group')}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-muted"
                >
                  <span className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-blue-500" />
                    Add to Group Expense
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${activeSection === 'group' ? 'rotate-180' : ''}`}
                  />
                </button>
                {activeSection === 'group' && (
                  <div className="border-t border-gray-100 bg-muted py-1">
                    {!Array.isArray(groups) || groups.length === 0 ? (
                      <div className="px-4 py-2 text-sm text-muted-foreground">
                        No groups available
                      </div>
                    ) : (
                      groups.map((group: any) => (
                        <button
                          key={group.id}
                          onClick={() => addToGroupMutation.mutate({ groupId: group.id })}
                          disabled={addToGroupMutation.isPending}
                          className="flex w-full items-center gap-2 px-6 py-2 text-left text-sm hover:bg-gray-100"
                        >
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100">
                            <Users className="h-3 w-3 text-blue-600" />
                          </div>
                          <span className="truncate">{group.name}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Lend/Borrow */}
              <div className="border-b border-gray-100">
                <button
                  onClick={() => setActiveSection(activeSection === 'lend' ? null : 'lend')}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-muted"
                >
                  <span className="flex items-center gap-2">
                    <ArrowRightLeft className="h-4 w-4 text-orange-500" />
                    Mark as Lend/Borrow
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${activeSection === 'lend' ? 'rotate-180' : ''}`}
                  />
                </button>
                {activeSection === 'lend' && (
                  <div className="border-t border-gray-100 bg-muted py-1">
                    <button
                      onClick={() => createLendBorrowMutation.mutate({ type: 'lend' })}
                      disabled={createLendBorrowMutation.isPending}
                      className="flex w-full items-center gap-2 px-6 py-2 text-left text-sm hover:bg-gray-100"
                    >
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100">
                        <UserPlus className="h-3 w-3 text-green-600" />
                      </div>
                      <span>I lent money</span>
                    </button>
                    <button
                      onClick={() => createLendBorrowMutation.mutate({ type: 'borrow' })}
                      disabled={createLendBorrowMutation.isPending}
                      className="flex w-full items-center gap-2 px-6 py-2 text-left text-sm hover:bg-gray-100"
                    >
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100">
                        <UserPlus className="h-3 w-3 text-red-600" />
                      </div>
                      <span>I borrowed money</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Category */}
              <div>
                <button
                  onClick={() => setActiveSection(activeSection === 'category' ? null : 'category')}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-muted"
                >
                  <span className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-purple-500" />
                    Change Category
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${activeSection === 'category' ? 'rotate-180' : ''}`}
                  />
                </button>
                {activeSection === 'category' && (
                  <div className="border-t border-gray-100 bg-muted py-1 max-h-48 overflow-y-auto">
                    {Array.isArray(categories) &&
                      categories.map((category: any) => (
                        <button
                          key={category.id}
                          onClick={() => updateCategoryMutation.mutate({ categoryId: category.id })}
                          disabled={updateCategoryMutation.isPending}
                          className={`flex w-full items-center gap-2 px-6 py-2 text-left text-sm hover:bg-gray-100 ${
                            transaction.categoryId === category.id ? 'bg-purple-50' : ''
                          }`}
                        >
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: category.color || '#888' }}
                          />
                          <span className="truncate">{category.name}</span>
                          {transaction.categoryId === category.id && (
                            <Check className="ml-auto h-4 w-4 text-purple-600" />
                          )}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
