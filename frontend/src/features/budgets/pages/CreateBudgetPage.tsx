import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { budgetsApi, categoriesApi, aiApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { useCurrency } from '@/hooks/useCurrency';
import { useSetPageTitle } from '@/contexts/PageTitleContext';

import { Sparkles } from 'lucide-react';
import { BudgetHeader } from '../components/BudgetHeader';
import { CategorySearch } from '../components/CategorySearch';
import { CategoryRow } from '../components/CategoryRow';
import { AIGenerateModal } from '../components/AIGenerateModal';
import { BudgetActions } from '../components/BudgetActions';

interface CategoryBudget {
  categoryId: string;
  categoryName: string;
  amount: number;
  reasoning?: string;
}

export default function CreateBudgetPage() {
  const { symbol } = useCurrency();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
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
        budgetsApi.create({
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
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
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
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/50">
      <BudgetHeader budgetMonth={budgetMonth} onMonthChange={setBudgetMonth} />

      <CategorySearch
        categories={availableCategories}
        onAddCategory={addCategory}
        onOpenAI={() => setShowAiModal(true)}
        totalBudget={totalBudget}
        symbol={symbol}
      />

      <div className="max-w-6xl mx-auto px-6 md:px-8 py-6 pb-24">
        {categoryBudgets.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border shadow-card p-12 md:p-16 text-center">
            <div className="max-w-md mx-auto">
              <div className="relative w-20 h-20 mx-auto mb-6">
                <div className="absolute inset-0 bg-primary/20 rounded-2xl blur-xl"></div>
                <div className="relative w-full h-full bg-gradient-to-br from-primary/20 to-primary/10 rounded-2xl flex items-center justify-center">
                  <Sparkles className="h-10 w-10 text-primary" />
                </div>
              </div>
              <h3 className="text-2xl font-semibold text-foreground mb-3">
                Start Building Your Budget
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-8">
                Search for categories above to add them manually, or let AI create a personalized
                budget based on your income.
              </p>
              <button
                onClick={() => setShowAiModal(true)}
                className="inline-flex items-center gap-2.5 px-6 py-3 bg-gradient-primary text-primary-foreground rounded-button hover:shadow-button-hover transition-all duration-300 font-semibold text-sm"
              >
                <Sparkles className="h-5 w-5" />
                Generate Budget with AI
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden divide-y divide-border">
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
