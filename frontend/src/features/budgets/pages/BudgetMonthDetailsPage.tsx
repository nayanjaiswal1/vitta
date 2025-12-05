import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { budgetsApi, categoriesApi } from '@services/api';
import { useCurrency } from '@/hooks/useCurrency';
import { format } from 'date-fns';
import {
    ArrowLeft,
    AlertTriangle,
    Edit2,
    Trash2,
    Calendar,
    TrendingUp,
    TrendingDown,
    Wallet,
    PieChart,
    MoreVertical,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';
import { getBudgetProgressColor, getBudgetProgressTextColor } from '../config/budgets.config';
import BudgetModal from '../components/BudgetModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from 'react-hot-toast';
import { Menu, Transition } from '@headlessui/react';
import { Fragment } from 'react';

export default function BudgetMonthDetailsPage() {
    const { year, month } = useParams<{ year: string; month: string }>();
    const navigate = useNavigate();
    const { symbol } = useCurrency();
    const queryClient = useQueryClient();
    const { confirmState, confirm, closeConfirm } = useConfirm();
    const [selectedBudget, setSelectedBudget] = useState<any>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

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

    const monthDate = new Date(Number(year), Number(month));
    const monthName = format(monthDate, 'MMMM yyyy');

    // Calculate totals
    const totalBudget = budgets?.reduce((sum: number, b: any) => sum + Number(b.amount), 0) || 0;
    const totalSpent = budgets?.reduce((sum: number, b: any) => sum + b.spent, 0) || 0;
    const remainingTotal = totalBudget - totalSpent;
    const overallPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

    return (
        <div className="max-w-7xl mx-auto space-y-6 pb-10 animate-in fade-in duration-500">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/budgets')}
                        className="group flex items-center justify-center w-9 h-9 rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
                    >
                        <ArrowLeft className="h-4 w-4 text-gray-600 group-hover:text-gray-900" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{monthName}</h1>
                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                                {budgets?.length || 0} Budgets
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="px-3 py-1.5 bg-white rounded-md border border-gray-200 shadow-sm flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">{year}</span>
                    </div>
                </div>
            </div>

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
                            <h3 className="text-2xl font-bold tracking-tight">{symbol()}{totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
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
                </div>

                {budgets && budgets.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {budgets.map((budget: any) => {
                            const amount = Number(budget.amount) || 0;
                            const spent = Number(budget.spent) || 0;
                            const percentage = amount > 0 ? (spent / amount) * 100 : 0;
                            const remaining = amount - spent;
                            const isOverBudget = percentage > 100;

                            return (
                                <div
                                    key={budget.id}
                                    className="group relative bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md hover:border-blue-100 transition-all duration-300"
                                >
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-1.5 rounded-lg ${isOverBudget ? 'bg-red-50' : 'bg-blue-50'}`}>
                                                <PieChart className={`h-4 w-4 ${isOverBudget ? 'text-red-500' : 'text-blue-500'}`} />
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

                                        <Menu as="div" className="relative flex-shrink-0">
                                            <Menu.Button className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors">
                                                <MoreVertical className="h-4 w-4" />
                                            </Menu.Button>
                                            <Transition
                                                as={Fragment}
                                                enter="transition ease-out duration-100"
                                                enterFrom="transform opacity-0 scale-95"
                                                enterTo="transform opacity-100 scale-100"
                                                leave="transition ease-in duration-75"
                                                leaveFrom="transform opacity-100 scale-100"
                                                leaveTo="transform opacity-0 scale-95"
                                            >
                                                <Menu.Items className="absolute right-0 mt-1 w-32 origin-top-right rounded-lg bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-10 p-1">
                                                    <Menu.Item>
                                                        {({ active }) => (
                                                            <button
                                                                onClick={() => handleEdit(budget)}
                                                                className={`${active ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                                                                    } group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium transition-colors`}
                                                            >
                                                                <Edit2 className="h-3.5 w-3.5" />
                                                                Edit
                                                            </button>
                                                        )}
                                                    </Menu.Item>
                                                    <Menu.Item>
                                                        {({ active }) => (
                                                            <button
                                                                onClick={() => handleDelete(budget.id)}
                                                                className={`${active ? 'bg-red-50 text-red-600' : 'text-gray-700'
                                                                    } group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium transition-colors`}
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                                Delete
                                                            </button>
                                                        )}
                                                    </Menu.Item>
                                                </Menu.Items>
                                            </Transition>
                                        </Menu>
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
