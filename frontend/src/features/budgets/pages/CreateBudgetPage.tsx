import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { budgetsApi, categoriesApi, aiApi } from '@services/api';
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
      <div className="absolute bottom-[-10%] left-[20%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-[120px] pointer-events-none mix-blend-multiply mix-blend-screen" />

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
            <div className="relative group rounded-3xl p-[1px] bg-gradient-to-b from-border/50 to-transparent overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"></div>
              <div className="relative bg-card/80 backdrop-blur-xl rounded-3xl p-12 md:p-20 text-center border-none shadow-2xl shadow-black/5">
                <div className="max-w-md mx-auto">
                  <div className="relative w-24 h-24 mx-auto mb-8">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-primary rounded-3xl blur-xl opacity-30 animate-pulse-glow"></div>
                    <div className="relative w-full h-full bg-gradient-to-br from-background to-muted border border-border/50 shadow-inner rounded-3xl flex items-center justify-center transform transition-transform duration-500 hover:scale-110 hover:-rotate-3">
                      <Sparkles className="h-12 w-12 text-primary drop-shadow-md" />
                    </div>
                  </div>
                  <h3 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70 mb-4 tracking-tight">
                    Design Your Financial Future
                  </h3>
                  <p className="text-base text-muted-foreground leading-relaxed mb-10">
                    Search for categories above to build your budget piece by piece, or harness the
                    power of AI to instantly craft a personalized budget based on your unique
                    profile.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <Button
                      onClick={() => setShowAiModal(true)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-600/90 text-white rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-300 font-semibold"
                    >
                      <Sparkles className="h-5 w-5 animate-pulse" />
                      Auto-Generate with AI
                    </Button>
                  </div>
                </div>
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
