import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { categoriesApi, aiApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { useCurrency } from '@/hooks/useCurrency';
import { useSetPageTitle } from '@/contexts/PageTitleContext';

import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BudgetHeader } from '../components/BudgetHeader';
import { CategorySearch } from '../components/CategorySearch';
import { CategoryRow } from '../components/CategoryRow';
import { AIGenerateModal } from '../components/AIGenerateModal';
import { BudgetActions } from '../components/BudgetActions';
import { useCreateBudget } from '../hooks/useBudgetMutations';

interface CategoryBudget {
  categoryId: string;
  categoryName: string;
  amount: number;
  reasoning?: string;
}

export default function CreateBudgetPage() {
  const { symbol } = useCurrency();
  const navigate = useNavigate();
  const currentMonth = new Date().toISOString().slice(0, 7);

  const [budgetMonth, setBudgetMonth] = useState(currentMonth);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [monthlyIncome, setMonthlyIncome] = useState<number>(0);
  const [showAiModal, setShowAiModal] = useState(false);

  useSetPageTitle('Create Budget');

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const createBudget = useCreateBudget();

  const generateAIMutation = useMutation({
    mutationFn: async () => {
      return aiApi.generateBudget({ monthlyIncome, additionalContext: '' });
    },
    onSuccess: (response: any) => {
      const responseData = response.data || response;
      if (responseData.budgets && Array.isArray(responseData.budgets)) {
        const aiBudgets: CategoryBudget[] = responseData.budgets.map((b: any) => ({
          categoryId: b.categoryId,
          categoryName: b.categoryName,
          amount: b.amount,
          reasoning: b.reasoning,
        }));
        setCategoryBudgets(aiBudgets);
        setShowAiModal(false);
        toast.success('Budget generated successfully');
      }
    },
    onError: () => toast.error('Failed to generate budget'),
  });

  const saveBudgetMutation = useMutation({
    mutationFn: async () => {
      const [year, month] = budgetMonth.split('-').map(Number);
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      const monthLabel = startDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      const promises = categoryBudgets.map((cb) =>
        createBudget.mutateAsync({
          name: `${cb.categoryName} - ${monthLabel}`,
          amount: cb.amount,
          period: 'monthly',
          type: 'category',
          categoryId: cb.categoryId,
          startDate: startDate.toISOString().split('T')[0],
          endDate: endDate.toISOString().split('T')[0],
          alertEnabled: true,
          alertThreshold: 80,
        }),
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      toast.success('Budget created successfully');
      navigate('/budgets');
    },
    onError: () => toast.error('Failed to create budget'),
  });

  const addCategory = (categoryId: string) => {
    const category = categories?.find((c: any) => c.id === categoryId);
    if (!category || categoryBudgets.find((cb) => cb.categoryId === categoryId)) return;

    setCategoryBudgets([
      ...categoryBudgets,
      { categoryId, categoryName: category.name, amount: 0 },
    ]);
  };

  const removeCategory = (categoryId: string) => {
    setCategoryBudgets(categoryBudgets.filter((cb) => cb.categoryId !== categoryId));
  };

  const updateAmount = (categoryId: string, amount: number) => {
    setCategoryBudgets(
      categoryBudgets.map((cb) =>
        cb.categoryId === categoryId ? { ...cb, amount: Math.max(0, amount) } : cb,
      ),
    );
  };

  const handleSave = () => {
    if (categoryBudgets.length === 0) {
      toast.error('Add at least one category');
      return;
    }
    if (categoryBudgets.some((cb) => cb.amount <= 0)) {
      toast.error('All amounts must be greater than $0');
      return;
    }
    saveBudgetMutation.mutate();
  };

  const totalBudget = categoryBudgets.reduce((sum, cb) => sum + (cb.amount || 0), 0);
  const canSave = categoryBudgets.length > 0 && categoryBudgets.every((cb) => cb.amount > 0);

  const availableCategories = Array.isArray(categories)
    ? categories.filter((c: any) => !categoryBudgets.find((cb) => cb.categoryId === c.id))
    : [];

  return (
    <div className="min-h-screen relative bg-background overflow-hidden">
      {/* Premium ambient background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px] pointer-events-none mix-blend-multiply mix-blend-screen" />
      <div className="absolute top-[40%] right-[-10%] w-[30%] h-[30%] bg-primary/10 rounded-full blur-[100px] pointer-events-none mix-blend-multiply mix-blend-screen" />
      <div className="absolute bottom-[-10%] left-[20%] w-[40%] h-[40%] bg-brand/10 rounded-full blur-[120px] pointer-events-none mix-blend-multiply mix-blend-screen" />

      <div className="relative z-10">
        <BudgetHeader budgetMonth={budgetMonth} onMonthChange={setBudgetMonth} />

        <div className="relative z-20 mt-4 backdrop-blur-sm bg-background/60 border-y border-border/50 sticky top-0 shadow-sm">
          <CategorySearch
            categories={availableCategories}
            onAddCategory={addCategory}
            onOpenAI={() => setShowAiModal(true)}
            totalBudget={totalBudget}
            symbol={symbol}
          />
        </div>

        <div className="max-w-6xl mx-auto px-6 md:px-8 py-6 pb-24">
          {categoryBudgets.length === 0 ? (
            <div className="rounded-card border border-dashed border-border bg-card p-10 text-center md:p-16">
              <div className="mx-auto max-w-md">
                <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-card border border-border bg-muted">
                  <Sparkles className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2">Start your budget</h3>
                <p className="mb-8 text-sm leading-relaxed text-muted-foreground">
                  Search for categories above to build the budget line by line, or let AI draft one
                  from your spending history.
                </p>
                <Button onClick={() => setShowAiModal(true)}>
                  <Sparkles className="h-4 w-4" />
                  Generate with AI
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-card border border-border bg-card shadow-card divide-y divide-border">
              {categoryBudgets.map((cb, index) => (
                <CategoryRow
                  key={cb.categoryId}
                  index={index + 1}
                  categoryName={cb.categoryName}
                  amount={cb.amount}
                  reasoning={cb.reasoning}
                  symbol={symbol}
                  onAmountChange={(amount) => updateAmount(cb.categoryId, amount)}
                  onRemove={() => removeCategory(cb.categoryId)}
                />
              ))}
            </div>
          )}
        </div>

        {categoryBudgets.length > 0 && (
          <BudgetActions
            totalBudget={totalBudget}
            symbol={symbol}
            onCancel={() => navigate('/budgets')}
            onSave={handleSave}
            canSave={canSave}
            isSaving={saveBudgetMutation.isPending}
            categoryCount={categoryBudgets.length}
          />
        )}
      </div>

      <AIGenerateModal
        isOpen={showAiModal}
        onClose={() => setShowAiModal(false)}
        monthlyIncome={monthlyIncome}
        onIncomeChange={setMonthlyIncome}
        onGenerate={() => generateAIMutation.mutate()}
        isGenerating={generateAIMutation.isPending}
        symbol={symbol}
      />
    </div>
  );
}
