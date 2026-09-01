import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useMutation, useQuery } from '@tanstack/react-query';
import { aiApi, settingsApi } from '@services/api';
import {
  ArrowLeft,
  Check,
  DollarSign,
  Sparkles,
  Save,
  Loader2,
  TrendingUp,
  Calendar,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useCurrency } from '@/hooks/useCurrency';
import { PageTitle } from '@/components/ui/PageTitle';
import { useCreateBudget } from '../hooks/useBudgetMutations';
import { FormInput } from '@/components/ui/form-input';

// Types
interface FinancialInfo {
  monthlyIncome: number;
  savingsGoal: number;
  debtPayments: number;
  regularExpenses: string[];
  additionalContext: string;
  budgetMonth: string; // Format: YYYY-MM
}

interface GeneratedBudget {
  categoryId: string;
  categoryName: string;
  amount: number;
  suggestedTags: string[];
  tagIds: string[];
  reasoning: string;
}

interface BudgetResponse {
  success: boolean;
  income: number;
  fixedExpenses: {
    savings: number;
    debt: number;
    regular: number;
    total: number;
  };
  availableForBudgets: number;
  budgets: GeneratedBudget[];
  summary: {
    totalAllocated: number;
    remaining: number;
    distribution: {
      needs: number;
      wants: number;
      savings: number;
    };
  };
  recommendations: string[];
  generatedAt: string;
}

export default function AIBudgetWizardPage() {
  const { symbol } = useCurrency();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  // Get current month in YYYY-MM format
  const currentMonth = new Date().toISOString().slice(0, 7);

  const [financialInfo, setFinancialInfo] = useState<FinancialInfo>({
    monthlyIncome: 0,
    savingsGoal: 0,
    debtPayments: 0,
    regularExpenses: [],
    additionalContext: '',
    budgetMonth: currentMonth,
  });
  const [generatedBudgets, setGeneratedBudgets] = useState<BudgetResponse | null>(null);
  const [editedBudgets, setEditedBudgets] = useState<GeneratedBudget[]>([]);
  const [newExpense, setNewExpense] = useState('');

  const createBudget = useCreateBudget();

  // Prefill income & fixed expenses from what the user saved last time
  const { data: savedSettings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.get(),
  });
  const [hasPrefilled, setHasPrefilled] = useState(false);
  useEffect(() => {
    if (hasPrefilled || !savedSettings) return;
    const { monthlyIncome, fixedExpenses } = savedSettings.preferences || {};
    if (monthlyIncome || fixedExpenses?.length) {
      setFinancialInfo((prev) => ({
        ...prev,
        monthlyIncome: monthlyIncome || prev.monthlyIncome,
        regularExpenses: fixedExpenses?.length ? fixedExpenses : prev.regularExpenses,
      }));
    }
    setHasPrefilled(true);
  }, [savedSettings, hasPrefilled]);

  // Mutation to generate budget
  const generateMutation = useMutation({
    mutationFn: aiApi.generateBudget,
    onSuccess: (data: any) => {
      setGeneratedBudgets(data);
      setEditedBudgets(data.budgets);
      setStep(2);
      toast.success('AI budget generated successfully!');
    },
    onError: (error: any) => {
      console.error('Budget generation error:', error);
      const errorMessage = error.response?.data?.message || 'Failed to generate budget';
      const errorDetails = error.response?.data?.error || '';
      toast.error(`${errorMessage} ${errorDetails ? `(${errorDetails})` : ''}`);
    },
  });

  // Mutation to save budgets
  const saveBudgetsMutation = useMutation({
    mutationFn: async (budgets: GeneratedBudget[]) => {
      // Calculate start and end dates based on selected month
      const [year, month] = financialInfo.budgetMonth.split('-').map(Number);
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0); // Last day of the month

      const promises = budgets.map((budget) =>
        createBudget.mutateAsync({
          name: `${budget.categoryName} - ${startDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
          amount: budget.amount,
          period: 'monthly',
          type: 'category',
          categoryId: budget.categoryId,
          startDate: startDate.toISOString().split('T')[0],
          endDate: endDate.toISOString().split('T')[0],
          alertEnabled: true,
          alertThreshold: 80,
          aiGenerated: true,
          notes: budget.reasoning,
        }),
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      toast.success('Budgets saved successfully!');
      navigate('/budgets');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to save budgets');
    },
  });

  const handleGenerate = () => {
    if (financialInfo.monthlyIncome <= 0) {
      toast.error('Please enter your monthly income');
      return;
    }
    // Exclude budgetMonth from the API payload as it's not allowed by the backend DTO
    const { budgetMonth, ...payload } = financialInfo;
    generateMutation.mutate(payload);
    settingsApi
      .update({
        monthlyIncome: financialInfo.monthlyIncome,
        fixedExpenses: financialInfo.regularExpenses,
      })
      .catch(() => {});
  };

  const handleAddExpense = () => {
    if (newExpense.trim()) {
      setFinancialInfo({
        ...financialInfo,
        regularExpenses: [...financialInfo.regularExpenses, newExpense],
      });
      setNewExpense('');
    }
  };

  const handleRemoveExpense = (index: number) => {
    setFinancialInfo({
      ...financialInfo,
      regularExpenses: financialInfo.regularExpenses.filter((_, i) => i !== index),
    });
  };

  const handleUpdateBudgetAmount = (index: number, newAmount: number) => {
    const updated = [...editedBudgets];
    updated[index].amount = newAmount;
    setEditedBudgets(updated);
  };

  const handleSaveBudgets = () => {
    if (editedBudgets.length === 0) {
      toast.error('No budgets to save');
      return;
    }
    saveBudgetsMutation.mutate(editedBudgets);
  };

  const totalAllocated = editedBudgets.reduce((sum, b) => sum + b.amount, 0);
  const remaining = generatedBudgets ? generatedBudgets.availableForBudgets - totalAllocated : 0;

  // Everything not spent on debt, regular expenses, or allocated categories ends up as savings.
  const totalSavings = generatedBudgets
    ? generatedBudgets.income -
      generatedBudgets.fixedExpenses.debt -
      generatedBudgets.fixedExpenses.regular -
      totalAllocated
    : 0;
  const savingsPercent = generatedBudgets?.income
    ? (totalSavings / generatedBudgets.income) * 100
    : 0;
  const health =
    savingsPercent < 0
      ? { label: 'Over Budget', className: 'bg-destructive/10 text-destructive' }
      : savingsPercent >= 40
        ? { label: 'Excellent', className: 'bg-success/10 text-success' }
        : savingsPercent >= 20
          ? { label: 'On Track', className: 'bg-primary/10 text-primary' }
          : { label: 'Save More', className: 'bg-warning/10 text-warning' };
  // ponytail: fixed 40/40/20 emergency/SIP/liquid split, revisit if users want it configurable
  const savingsSplit =
    totalSavings > 0
      ? {
          emergency: totalSavings * 0.4,
          sip: totalSavings * 0.4,
          liquid: totalSavings * 0.2,
        }
      : null;

  return (
    <div className="max-w-5xl mx-auto space-y-4 sm:space-y-5">
      {/* Header */}
      <PageTitle
        title="AI Budget Wizard"
        description="Create a personalized budget with AI assistance"
        actions={
          <Button
            variant="ghost"
            onClick={() => (step > 1 ? setStep(step - 1) : navigate('/budgets'))}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="text-sm font-medium">Back</span>
          </Button>
        }
      />

      {/* Progress Steps */}
      <div className="bg-card rounded-lg shadow p-4 sm:p-5">
        <div className="flex items-center justify-between">
          {[1, 2, 3].map((stepNum) => (
            <div key={stepNum} className="flex items-center flex-1">
              <div
                className={`flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full font-semibold text-sm ${
                  step >= stepNum
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/10 text-muted-foreground'
                }`}
              >
                {step > stepNum ? <Check className="h-4 w-4" /> : stepNum}
              </div>
              {stepNum < 3 && (
                <div
                  className={`flex-1 h-1 mx-2 ${step > stepNum ? 'bg-primary/10' : 'bg-muted/10'}`}
                />
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs sm:text-sm">
          <span className={step >= 1 ? 'text-primary font-medium' : 'text-muted-foreground'}>
            Financial Info
          </span>
          <span className={step >= 2 ? 'text-primary font-medium' : 'text-muted-foreground'}>
            Review & Edit
          </span>
          <span className={step >= 3 ? 'text-primary font-medium' : 'text-muted-foreground'}>
            Save Budget
          </span>
        </div>
      </div>

      {/* Step 1: Financial Information */}
      {step === 1 && (
        <div className="bg-card rounded-lg shadow p-4 sm:p-5 space-y-4 sm:space-y-5">
          <h2 className="text-lg font-semibold text-foreground">Tell us about your finances</h2>

          <div className="space-y-3.5">
            {/* Budget Month */}
            <FormInput
              id="budget-month"
              label="Budget Month"
              type="month"
              value={financialInfo.budgetMonth}
              onChange={(e) =>
                setFinancialInfo({
                  ...financialInfo,
                  budgetMonth: e.target.value,
                })
              }
              required
              helperText="Select the month for which you want to create budgets"
            />

            {/* Monthly Income */}
            <FormInput
              id="monthly-income"
              label="Monthly Income"
              type="number"
              value={financialInfo.monthlyIncome || ''}
              onChange={(e) =>
                setFinancialInfo({
                  ...financialInfo,
                  monthlyIncome: parseFloat(e.target.value) || 0,
                })
              }
              placeholder="5000"
              required
            />

            {/* Savings Goal */}
            <FormInput
              id="savings-goal"
              label="Monthly Savings Goal (Optional)"
              type="number"
              value={financialInfo.savingsGoal || ''}
              onChange={(e) =>
                setFinancialInfo({
                  ...financialInfo,
                  savingsGoal: parseFloat(e.target.value) || 0,
                })
              }
              placeholder="1000"
            />

            {/* Debt Payments */}
            <FormInput
              id="debt-payments"
              label="Monthly Debt Payments (Optional)"
              type="number"
              value={financialInfo.debtPayments || ''}
              onChange={(e) =>
                setFinancialInfo({
                  ...financialInfo,
                  debtPayments: parseFloat(e.target.value) || 0,
                })
              }
              placeholder="500"
            />

            {/* Regular Expenses */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Regular Monthly Expenses (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newExpense}
                  onChange={(e) => setNewExpense(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddExpense()}
                  className="flex-1 px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  placeholder="e.g., Rent: $1200"
                />
                <Button variant="default" size="sm" onClick={handleAddExpense}>
                  Add
                </Button>
              </div>
              {financialInfo.regularExpenses.length > 0 && (
                <div className="mt-2 space-y-2">
                  {financialInfo.regularExpenses.map((expense, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-muted px-3 py-2 rounded-lg"
                    >
                      <span className="text-sm text-foreground">{expense}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveExpense(index)}
                        className="text-destructive hover:text-destructive"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Additional Context */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Additional Context (Optional)
              </label>
              <textarea
                value={financialInfo.additionalContext}
                onChange={(e) =>
                  setFinancialInfo({
                    ...financialInfo,
                    additionalContext: e.target.value,
                  })
                }
                rows={3}
                className="w-full px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="e.g., I have a family of 4 and want to save for a vacation"
              />
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={generateMutation.isPending}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-2.5 sm:py-3 rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 shadow-card hover:shadow-card-hover transition-all font-medium"
          >
            {generateMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                Generating Budget...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                Generate AI Budget
              </>
            )}
          </Button>
        </div>
      )}

      {/* Step 2: Review & Edit */}
      {step === 2 && generatedBudgets && (
        <div className="space-y-4">
          {/* Month Banner */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg shadow p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Creating budgets for</p>
                <h2 className="text-xl font-bold">
                  {new Date(financialInfo.budgetMonth + '-01').toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </h2>
              </div>
              <Calendar className="h-10 w-10 opacity-80" />
            </div>
          </div>

          {/* Summary Card */}
          <div className="bg-card rounded-lg shadow p-4 sm:p-5">
            <h2 className="text-lg font-semibold text-foreground mb-3">Budget Summary</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-muted rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Monthly Income</p>
                <p className="text-lg sm:text-xl font-bold text-foreground">
                  {symbol()}
                  {generatedBudgets.income.toFixed(0)}
                </p>
              </div>
              <div className="bg-warning/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Fixed Expenses</p>
                <p className="text-lg sm:text-xl font-bold text-warning">
                  {symbol()}
                  {generatedBudgets.fixedExpenses.total.toFixed(0)}
                </p>
              </div>
              <div className="bg-primary/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Total Allocated</p>
                <p className="text-lg sm:text-xl font-bold text-primary">
                  {symbol()}
                  {totalAllocated.toFixed(0)}
                </p>
              </div>
              <div
                className={`${remaining >= 0 ? 'bg-success/10' : 'bg-destructive/10'} rounded-lg p-3`}
              >
                <p className="text-xs text-muted-foreground mb-1">Remaining</p>
                <p
                  className={`text-lg sm:text-xl font-bold ${
                    remaining >= 0 ? 'text-success' : 'text-destructive'
                  }`}
                >
                  {symbol()}
                  {remaining.toFixed(0)}
                </p>
              </div>
            </div>
          </div>

          {/* Budget Health */}
          <div className="bg-card rounded-lg shadow p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-foreground">Budget Health</h2>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${health.className}`}>
                {health.label}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="bg-muted rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Monthly Savings</p>
                <p className="text-lg sm:text-xl font-bold text-foreground">
                  {symbol()}
                  {totalSavings.toFixed(0)}
                </p>
              </div>
              <div className="bg-muted rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Savings Rate</p>
                <p className="text-lg sm:text-xl font-bold text-foreground">
                  {savingsPercent.toFixed(0)}%
                </p>
              </div>
            </div>
            {savingsSplit && (
              <div className="mt-3">
                <p className="text-xs text-muted-foreground mb-2">Suggested savings split</p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-muted rounded-lg p-2 text-center">
                    <p className="text-xs text-muted-foreground">Emergency</p>
                    <p className="text-sm font-semibold text-foreground">
                      {symbol()}
                      {savingsSplit.emergency.toFixed(0)}
                    </p>
                  </div>
                  <div className="bg-muted rounded-lg p-2 text-center">
                    <p className="text-xs text-muted-foreground">SIP</p>
                    <p className="text-sm font-semibold text-foreground">
                      {symbol()}
                      {savingsSplit.sip.toFixed(0)}
                    </p>
                  </div>
                  <div className="bg-muted rounded-lg p-2 text-center">
                    <p className="text-xs text-muted-foreground">Liquid</p>
                    <p className="text-sm font-semibold text-foreground">
                      {symbol()}
                      {savingsSplit.liquid.toFixed(0)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Budget Categories */}
          <div className="bg-card rounded-lg shadow p-4 sm:p-5">
            <h2 className="text-lg font-semibold text-foreground mb-3">
              Budget Distribution ({editedBudgets.length} categories)
            </h2>
            <div className="space-y-3">
              {editedBudgets.map((budget, index) => (
                <div
                  key={index}
                  className="border border-border rounded-lg p-3 hover:border-primary/20 hover:shadow-card transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground text-sm">
                          {budget.categoryName}
                        </h3>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {budget.reasoning}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {budget.suggestedTags.map((tag, tagIndex) => (
                          <span
                            key={tagIndex}
                            className="px-2 py-0.5 bg-primary/10 text-primary rounded-full text-xs font-medium"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:flex-shrink-0">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <input
                        type="number"
                        value={budget.amount}
                        onChange={(e) =>
                          handleUpdateBudgetAmount(index, parseFloat(e.target.value) || 0)
                        }
                        className="w-28 px-2.5 py-1.5 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Recommendations */}
          {generatedBudgets.recommendations.length > 0 && (
            <div className="bg-primary/10 rounded-lg p-4 border border-primary/20">
              <h3 className="font-semibold text-primary mb-2 flex items-center gap-2 text-sm">
                <TrendingUp className="h-4 w-4" />
                AI Recommendations
              </h3>
              <ul className="space-y-1.5">
                {generatedBudgets.recommendations.map((rec, index) => (
                  <li key={index} className="text-xs text-primary leading-relaxed">
                    • {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Button variant="outline" size="sm" onClick={() => setStep(1)}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              onClick={handleSaveBudgets}
              disabled={saveBudgetsMutation.isPending || remaining < 0}
              size="sm"
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-green-700 text-white px-5 py-2.5 rounded-lg hover:from-green-700 hover:to-green-800 disabled:opacity-50 transition-all font-medium shadow-card hover:shadow-card-hover"
            >
              {saveBudgetsMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Budgets...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save All Budgets ({editedBudgets.length})
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
