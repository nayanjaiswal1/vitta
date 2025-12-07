import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { budgetsApi, categoriesApi } from '@services/api';
import { useCurrency } from '@/hooks/useCurrency';
import { format } from 'date-fns';
import {
    AlertTriangle,
    Edit2,
    Trash2,
    TrendingUp,
    TrendingDown,
    Wallet,
    CheckCircle2,
    AlertCircle,
    LayoutGrid,
    Table,
    Target,
} from 'lucide-react';
import { getBudgetProgressColor } from '../config/budgets.config';
import BudgetModal from '../components/BudgetModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from 'react-hot-toast';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { PageTitle } from '@/components/ui/PageTitle';

export default function BudgetMonthDetailsPage() {
    const { year, month } = useParams<{ year: string; month: string }>();
    const navigate = useNavigate();
    const { symbol } = useCurrency();
    const queryClient = useQueryClient();
    const { confirmState, confirm, closeConfirm } = useConfirm();
    const [selectedBudget, setSelectedBudget] = useState<any>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

    // Set page title dynamically
    const monthDate = new Date(Number(year), Number(month));
    const monthName = format(monthDate, 'MMMM yyyy');
    useSetPageTitle(`Budgets / ${monthName}`);

    const { data: budgets, isLoading } = useQuery({
        queryKey: ['budgets', year, month],
        queryFn: async () => {
            const response = await budgetsApi.getBudgetsByMonth(Number(year), Number(month));
            const data = Array.isArray(response) ? response : (response as any)?.data;
            return Array.isArray(data) ? data : [];
        },
    });

    const { data: categories } = useQuery({
        queryKey: ['categories'],
        queryFn: categoriesApi.getAll,
    });

    const deleteMutation = useMutation({
        mutationFn: budgetsApi.delete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['budgets'] });
            queryClient.invalidateQueries({ queryKey: ['monthly-summaries'] });
            toast.success('Budget deleted successfully');
        },
        onError: (error: any) => {
            toast.error(error.message || 'Failed to delete budget');
        },
    });

    const handleEdit = (budget: any) => {
        setSelectedBudget(budget);
        setIsModalOpen(true);
    };

    const handleDelete = (id: string) => {
        confirm({
            title: 'Delete Budget',
            message: 'Are you sure you want to delete this budget? This action cannot be undone.',
            variant: 'danger',
            confirmLabel: 'Delete',
            onConfirm: async () => {
                await deleteMutation.mutateAsync(id);
            },
        });
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedBudget(null);
    };

    const getCategoryName = (categoryId: string) => {
        const category = categories?.data?.find((c: any) => c.id === categoryId);
        return category?.name || 'General';
    };

    if (isLoading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                    <p className="text-gray-500 font-medium animate-pulse">Loading your financial data...</p>
                </div>
            </div>
        );
    }

    // Calculate totals
    const totalBudget = budgets?.reduce((sum: number, b: any) => sum + Number(b.amount), 0) || 0;
    const totalSpent = budgets?.reduce((sum: number, b: any) => sum + b.spent, 0) || 0;
    const remainingTotal = totalBudget - totalSpent;
    const overallPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

    // Calculate days in month
    const today = new Date();
    const currentMonth = Number(month);
    const currentYear = Number(year);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const currentDay = today.getMonth() === currentMonth && today.getFullYear() === currentYear ? today.getDate() : 1;
    const daysRemaining = lastDayOfMonth - currentDay + 1;
    const totalDaysInMonth = lastDayOfMonth;
    const daysElapsed = currentDay > 0 ? currentDay : 1;

    return (
        <div className="max-w-7xl mx-auto space-y-6 pb-10 animate-in fade-in duration-500">
            {/* Page Title with Breadcrumbs */}
            <PageTitle
                title={monthName}
                breadcrumbs={[
                    { label: 'Budgets', href: '/budgets' },
                    { label: monthName }
                ]}
                description={`${budgets?.length || 0} budget ${budgets?.length === 1 ? 'category' : 'categories'} for this month`}
            />

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Total Budget Card */}
                <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 p-5 text-white shadow-lg">
                    <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/5 blur-2xl"></div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="p-1.5 bg-white/10 rounded-lg backdrop-blur-md">
                                <Wallet className="h-4 w-4 text-blue-300" />
                            </div>
                            <span className="text-gray-300 font-medium text-xs uppercase tracking-wide">Total Budgeted</span>
                        </div>
                        <div className="space-y-0.5">
                            <h3 className="text-2xl font-bold tracking-tight text-white">{symbol()}{totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
                            <p className="text-gray-400 text-xs">Allocated for this month</p>
                        </div>
                    </div>
                </div>

                {/* Total Spent Card */}
                <div className="relative overflow-hidden rounded-xl bg-white p-5 shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-orange-50 rounded-lg">
                                <TrendingDown className="h-4 w-4 text-orange-500" />
                            </div>
                            <span className="text-gray-600 font-medium text-xs uppercase tracking-wide">Total Spent</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${overallPercentage > 100 ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                            {overallPercentage.toFixed(1)}%
                        </span>
                    </div>
                    <div className="space-y-0.5">
                        <h3 className="text-2xl font-bold text-gray-900 tracking-tight">{symbol()}{totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
                        <div className="w-full bg-gray-100 rounded-full h-1 mt-3 overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${overallPercentage > 100 ? 'bg-red-500' : 'bg-orange-500'}`}
                                style={{ width: `${Math.min(overallPercentage, 100)}%` }}
                            ></div>
                        </div>
                    </div>
                </div>

                {/* Remaining Card */}
                <div className="relative overflow-hidden rounded-xl bg-white p-5 shadow-sm border border-gray-100">
                    <div className="flex items-center gap-2 mb-3">
                        <div className={`p-1.5 rounded-lg ${remainingTotal < 0 ? 'bg-red-50' : 'bg-green-50'}`}>
                            <TrendingUp className={`h-4 w-4 ${remainingTotal < 0 ? 'text-red-500' : 'text-green-500'}`} />
                        </div>
                        <span className="text-gray-600 font-medium text-xs uppercase tracking-wide">Remaining</span>
                    </div>
                    <div className="space-y-0.5">
                        <h3 className={`text-2xl font-bold tracking-tight ${remainingTotal < 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {symbol()}{Math.abs(remainingTotal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </h3>
                        <p className="text-gray-500 text-xs">
                            {remainingTotal < 0 ? 'Over budget' : 'Available'}
                        </p>
                    </div>
                </div>

            </div>

            {/* Budgets List */}
            <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                    <h2 className="text-base font-semibold text-gray-900">Budget Categories</h2>
                    <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
                        <button
                            onClick={() => setViewMode('card')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'card'
                                ? 'bg-white text-gray-900 shadow-sm'
                                : 'text-gray-500 hover:text-gray-900 hover:bg-white/50'
                                }`}
                        >
                            <LayoutGrid className="h-3.5 w-3.5" />
                            Grid
                        </button>
                        <button
                            onClick={() => setViewMode('table')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'table'
                                ? 'bg-white text-gray-900 shadow-sm'
                                : 'text-gray-500 hover:text-gray-900 hover:bg-white/50'
                                }`}
                        >
                            <Table className="h-3.5 w-3.5" />
                            Table
                        </button>
                    </div>
                </div>

                {budgets && budgets.length > 0 ? (
                    viewMode === 'card' ? (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {budgets.map((budget: any) => {
                                const amount = Number(budget.amount) || 0;
                                const spent = Number(budget.spent) || 0;
                                const percentage = amount > 0 ? (spent / amount) * 100 : 0;
                                const remaining = amount - spent;
                                const isOverBudget = percentage > 100;
                                const needToSpend = daysRemaining > 0 ? remaining / daysRemaining : 0;

                                return (
                                    <div
                                        key={budget.id}
                                        className="group relative bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md hover:border-blue-100 transition-all duration-300"
                                    >
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg ${isOverBudget ? 'bg-red-50' : 'bg-blue-50'}`}>
                                                    <DynamicIcon
                                                        name={budget.category?.icon || 'PieChart'}
                                                        className={`h-5 w-5 ${isOverBudget ? 'text-red-500' : 'text-blue-500'}`}
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="font-semibold text-sm text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                                                        {budget.name}
                                                    </h3>
                                                    <p className="text-xs text-gray-500 truncate">
                                                        {getCategoryName(budget.categoryId)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => handleEdit(budget)}
                                                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                                    title="Edit Budget"
                                                >
                                                    <Edit2 className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(budget.id)}
                                                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                    title="Delete Budget"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <div className="flex items-end justify-between">
                                                <div>
                                                    <p className="text-[10px] text-gray-500 font-medium mb-0.5 uppercase">Spent</p>
                                                    <p className="text-base font-bold text-gray-900">{symbol()}{spent.toLocaleString()}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] text-gray-500 font-medium mb-0.5 uppercase">Limit</p>
                                                    <p className="text-sm font-semibold text-gray-600">{symbol()}{amount.toLocaleString()}</p>
                                                </div>
                                            </div>

                                            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-500 ${getBudgetProgressColor(percentage)}`}
                                                    style={{ width: `${Math.min(percentage, 100)}%` }}
                                                />
                                            </div>

                                            <div className="flex items-center justify-between pt-0.5">
                                                <div className="flex items-center gap-1">
                                                    {isOverBudget ? (
                                                        <AlertCircle className="h-3 w-3 text-red-500" />
                                                    ) : (
                                                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                                                    )}
                                                    <span className={`text-[10px] font-medium ${isOverBudget ? 'text-red-600' : 'text-green-600'}`}>
                                                        {isOverBudget ? 'Over' : 'Good'}
                                                    </span>
                                                </div>
                                                <span className="text-[10px] font-medium text-gray-500">
                                                    {percentage.toFixed(0)}%
                                                </span>
                                            </div>

                                            {/* Need to spend per day for this budget */}
                                            {needToSpend > 0 && (
                                                <div className="mt-2 pt-2 border-t border-gray-50">
                                                    <div className="flex items-center gap-1.5">
                                                        <Target className="h-3 w-3 text-purple-500" />
                                                        <span className="text-[10px] text-gray-500 font-medium">
                                                            Need: {symbol()}{needToSpend.toFixed(2)}/day
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {budget.alertThreshold && (
                                            <div className="mt-3 pt-2 border-t border-gray-50 flex items-center gap-1.5">
                                                <AlertTriangle className="h-3 w-3 text-amber-500" />
                                                <span className="text-[10px] text-gray-400 font-medium">Alert: {budget.alertThreshold}%</span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        /* Table View */
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b border-gray-200">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Category</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Amount</th>
                                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">Progress</th>
                                            <th className="w-[1%] whitespace-nowrap pl-4 pr-2 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {budgets.map((budget: any) => {
                                            const amount = Number(budget.amount) || 0;
                                            const spent = Number(budget.spent) || 0;
                                            const percentage = amount > 0 ? (spent / amount) * 100 : 0;
                                            const remaining = amount - spent;
                                            const isOverBudget = percentage > 100;

                                            // Determine tag color based on name keywords
                                            let tagColor = 'bg-gray-100 text-gray-700';
                                            let tagLabel = 'Other';
                                            const nameLower = budget.name.toLowerCase();

                                            if (nameLower.includes('need') || nameLower.includes('essential') || nameLower.includes('rent') ||
                                                nameLower.includes('food') || nameLower.includes('utilities') || nameLower.includes('groceries')) {
                                                tagColor = 'bg-red-50 text-red-700 border border-red-200';
                                                tagLabel = 'Need';
                                            } else if (nameLower.includes('want') || nameLower.includes('entertainment') ||
                                                nameLower.includes('shopping') || nameLower.includes('dining')) {
                                                tagColor = 'bg-blue-50 text-blue-700 border border-blue-200';
                                                tagLabel = 'Want';
                                            } else if (nameLower.includes('saving') || nameLower.includes('investment') ||
                                                nameLower.includes('emergency')) {
                                                tagColor = 'bg-green-50 text-green-700 border border-green-200';
                                                tagLabel = 'Savings';
                                            }

                                            return (
                                                <tr key={budget.id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`p-2 rounded-lg ${isOverBudget ? 'bg-red-50' : 'bg-blue-50'}`}>
                                                                <DynamicIcon
                                                                    name={budget.category?.icon || 'PieChart'}
                                                                    className={`h-4 w-4 ${isOverBudget ? 'text-red-500' : 'text-blue-500'}`}
                                                                />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-semibold text-gray-900 mb-1">{budget.name}</p>
                                                                <div className="flex items-center gap-2">
                                                                    <p className="text-xs text-gray-500">{getCategoryName(budget.categoryId)}</p>
                                                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${tagColor}`}>
                                                                        {tagLabel}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="text-sm font-semibold text-gray-900">
                                                            {symbol()}{spent.toLocaleString()} / {symbol()}{amount.toLocaleString()}
                                                        </div>
                                                        <div className={`text-xs font-medium mt-0.5 ${remaining < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                                            {remaining < 0 ? 'Over by ' : 'Left: '}{symbol()}{Math.abs(remaining).toLocaleString()}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex flex-col items-center gap-2">
                                                            <div className="w-full max-w-[120px] h-2 bg-gray-100 rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full transition-all ${getBudgetProgressColor(percentage)}`}
                                                                    style={{ width: `${Math.min(percentage, 100)}%` }}
                                                                />
                                                            </div>
                                                            <div className="flex items-center gap-1.5">
                                                                {isOverBudget ? (
                                                                    <>
                                                                        <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                                                                        <span className="text-xs font-semibold text-red-600">{percentage.toFixed(0)}%</span>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                                                                        <span className="text-xs font-semibold text-gray-700">{percentage.toFixed(0)}%</span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="pl-4 pr-2 py-4 whitespace-nowrap">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <button
                                                                onClick={() => handleEdit(budget)}
                                                                className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                                                title="Edit Budget"
                                                            >
                                                                <Edit2 className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(budget.id)}
                                                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                                title="Delete Budget"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100 border-dashed">
                        <div className="p-3 bg-gray-50 rounded-full mb-3">
                            <Wallet className="h-6 w-6 text-gray-400" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900">No budgets found</h3>
                        <p className="text-gray-500 text-xs mt-1 max-w-xs text-center">
                            You haven't set up any budgets for this month yet.
                        </p>
                        <button
                            onClick={() => navigate('/budgets')}
                            className="mt-4 px-5 py-2 bg-blue-600 text-white text-xs font-medium rounded-full hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/20"
                        >
                            Create Budget
                        </button>
                    </div>
                )}
            </div>

            <BudgetModal
                isOpen={isModalOpen}
                budget={selectedBudget}
                onClose={handleCloseModal}
            />

            <ConfirmDialog {...confirmState} onClose={closeConfirm} />
        </div>
    );
}
