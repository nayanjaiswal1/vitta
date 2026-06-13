import { useState } from 'react';
import {
  Edit,
  Trash2,
  TrendingUp,
  TrendingDown,
  Calendar,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { transactionsApi } from '@services/api';
import { useReconciliationHistory } from '../hooks/useReconciliation';
import { useCurrency } from '@/hooks/useCurrency';

interface AccountCardsViewProps {
  accounts: any[];
  onEdit: (account: any) => void;
  onDelete: (id: string, name: string) => void;
  onReconcile: (account: any) => void;
  getAccountIcon: (type: string) => any;
}

export function AccountCardsView({
  accounts,
  onEdit,
  onDelete,
  onReconcile,
  getAccountIcon,
}: AccountCardsViewProps) {
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'transactions' | 'statements'>('transactions');
  const navigate = useNavigate();
  const { formatLocale } = useCurrency();

  const safeAccounts = Array.isArray(accounts) ? accounts : [];

  const handleCardClick = (accountId: string) => {
    setSelectedAccountId(selectedAccountId === accountId ? null : accountId);
    setActiveTab('transactions'); // Reset to transactions tab when selecting a new card
  };

  const selectedAccount = safeAccounts.find((acc) => acc.id === selectedAccountId);

  const { data: transactions } = useQuery({
    queryKey: ['transactions', { accountId: selectedAccountId }],
    queryFn: () => transactionsApi.getAll({ accountId: selectedAccountId, limit: 10 }),
    enabled: !!selectedAccountId,
  });

  const { data: reconciliationHistory } = useReconciliationHistory(selectedAccountId!);

  const transactionsList = transactions || [];
  const statementsList = reconciliationHistory || [];

  const getCardGradient = (type: string, index: number) => {
    const gradients = [
      'from-blue-500/90 via-blue-600/90 to-indigo-700/90',
      'from-purple-500/90 via-purple-600/90 to-pink-600/90',
      'from-emerald-500/90 via-teal-600/90 to-cyan-700/90',
      'from-orange-500/90 via-red-600/90 to-pink-700/90',
      'from-indigo-500/90 via-purple-600/90 to-blue-700/90',
      'from-rose-500/90 via-pink-600/90 to-fuchsia-700/90',
      'from-teal-500/90 via-emerald-600/90 to-green-700/90',
      'from-amber-500/90 via-orange-600/90 to-red-700/90',
    ];
    return gradients[index % gradients.length];
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {safeAccounts.map((account, index) => {
            const Icon = getAccountIcon(account.type);
            const gradient = getCardGradient(account.type, index);
            const isSelected = selectedAccountId === account.id;

            return (
              <div
                key={account.id}
                className={`relative group cursor-pointer transition-all duration-300 ${
                  isSelected
                    ? 'ring-4 ring-primary/50 rounded-3xl transform scale-[1.02]'
                    : 'hover:scale-[1.02]'
                }`}
                onClick={() => handleCardClick(account.id)}
              >
                {/* Glass Card */}
                <div
                  className="relative rounded-3xl overflow-hidden shadow-xl backdrop-blur-xl border border-white/20 aspect-[1.586/1]"
                  style={{
                    background: `linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))`,
                  }}
                >
                  {/* Gradient Background */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-90`} />

                  {/* Glass Effect Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/10" />

                  {/* Decorative Blur Circles */}
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/20 rounded-full blur-3xl" />
                  <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-black/10 rounded-full blur-3xl" />

                  {/* Card Content */}
                  <div className="relative h-full p-6 flex flex-col justify-between text-white">
                    {/* Top Section */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-white/20 backdrop-blur-sm rounded-xl">
                          <Icon className="h-5 w-5 text-white" />
                        </div>
                        <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">
                          {account.type}
                        </p>
                      </div>

                      <div
                        className={`flex gap-2 transition-opacity duration-200 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(account);
                          }}
                          className="p-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg transition-all"
                          title="Edit"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(account.id, account.name);
                          }}
                          className="p-2 bg-white/20 hover:bg-destructive/30 backdrop-blur-sm rounded-lg transition-all"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Account Name & Balance */}
                    <div>
                      <h3 className="text-lg font-bold mb-1 drop-shadow-card truncate pr-4">
                        {account.name}
                      </h3>
                      <p className="text-3xl font-bold drop-shadow-card tracking-tight">
                        {formatLocale(account.balance)}
                      </p>
                    </div>

                    {/* Footer Info */}
                    <div className="flex items-end justify-between">
                      <div className="flex flex-col">
                        <p className="text-[10px] opacity-70 mb-0.5">Account Number</p>
                        <p className="text-sm font-mono tracking-wider opacity-90">
                          •••• {account.id.slice(-4)}
                        </p>
                      </div>
                      {account.currency && account.currency !== 'USD' && (
                        <span className="px-2 py-1 rounded-md bg-white/20 text-xs font-bold backdrop-blur-md">
                          {account.currency}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Selection Indicator Arrow */}
                {isSelected && (
                  <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[10px] border-t-primary/50" />
                )}
              </div>
            );
          })}
        </div>

        {/* Transaction Details Panel (appears when card is selected) */}
        {selectedAccount && (
          <div className="max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Glass Panel */}
            <div className="rounded-3xl overflow-hidden backdrop-blur-xl bg-card/90 border border-border/50 shadow-2xl">
              {/* Tabs */}
              <div className="flex border-b border-border/50 bg-muted/20">
                <Button
                  variant="ghost"
                  onClick={() => setActiveTab('transactions')}
                  className={`flex-1 rounded-none border-b-2 h-auto py-4 px-6 text-sm font-semibold transition-colors ${
                    activeTab === 'transactions'
                      ? 'border-primary/40 text-foreground bg-white/50'
                      : 'border-transparent text-foreground/60 hover:bg-white/30 hover:text-foreground'
                  }`}
                >
                  Transactions
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setActiveTab('statements')}
                  className={`flex-1 rounded-none border-b-2 h-auto py-4 px-6 text-sm font-semibold transition-colors ${
                    activeTab === 'statements'
                      ? 'border-primary/40 text-foreground bg-white/50'
                      : 'border-transparent text-foreground/60 hover:bg-white/30 hover:text-foreground'
                  }`}
                >
                  Statements
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => onReconcile(selectedAccount)}
                  className="flex-1 rounded-none border-b-2 border-transparent h-auto py-4 px-6 text-sm font-semibold text-foreground/60 hover:bg-white/30 hover:text-foreground transition-colors"
                >
                  Upload Statement
                </Button>
              </div>

              {/* Content */}
              <div className="p-6 max-h-96 overflow-y-auto">
                {activeTab === 'transactions' ? (
                  // Transactions Tab Content
                  transactionsList.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-muted-foreground font-medium">No transactions yet</p>
                      <Button
                        variant="default"
                        onClick={() => navigate(`/transactions?accountId=${selectedAccount.id}`)}
                        className="mt-4 rounded-full"
                      >
                        Add Transaction
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {transactionsList.map((transaction: any) => (
                        <div
                          key={transaction.id}
                          onClick={() => navigate(`/transactions?id=${transaction.id}`)}
                          className="flex items-center justify-between p-4 rounded-2xl bg-card/60 backdrop-blur-sm hover:bg-card/80 transition-all cursor-pointer border border-border/30"
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <div
                              className={`p-2 rounded-xl ${
                                transaction.type === 'income'
                                  ? 'bg-success/10 text-success'
                                  : 'bg-destructive/10 text-destructive'
                              }`}
                            >
                              {transaction.type === 'income' ? (
                                <TrendingUp className="h-4 w-4" />
                              ) : (
                                <TrendingDown className="h-4 w-4" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-foreground truncate">
                                {transaction.description}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                {new Date(transaction.date).toLocaleDateString()}
                                {transaction.category && <span>• {transaction.category.name}</span>}
                              </div>
                            </div>
                          </div>
                          <p
                            className={`text-lg font-bold ${
                              transaction.type === 'income' ? 'text-success' : 'text-destructive'
                            }`}
                          >
                            {transaction.type === 'income' ? '+' : '-'}
                            {formatLocale(transaction.amount)}
                          </p>
                        </div>
                      ))}

                      <Button
                        variant="ghost"
                        onClick={() => navigate(`/transactions?accountId=${selectedAccount.id}`)}
                        className="w-full rounded-2xl"
                      >
                        View All Transactions →
                      </Button>
                    </div>
                  )
                ) : // Statements Tab Content
                statementsList.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground font-medium">No statements uploaded yet</p>
                    <Button
                      variant="default"
                      onClick={() => onReconcile(selectedAccount)}
                      className="mt-4 rounded-full"
                    >
                      Upload First Statement
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {statementsList.map((reconciliation: any) => {
                      const getStatusIcon = (status: string) => {
                        switch (status) {
                          case 'completed':
                            return <CheckCircle className="h-5 w-5 text-success" />;
                          case 'in_progress':
                            return <Clock className="h-5 w-5 text-primary" />;
                          case 'cancelled':
                            return <XCircle className="h-5 w-5 text-destructive" />;
                          default:
                            return <FileText className="h-5 w-5 text-muted-foreground" />;
                        }
                      };

                      const getStatusColor = (status: string) => {
                        switch (status) {
                          case 'completed':
                            return 'text-success bg-success/10';
                          case 'in_progress':
                            return 'text-primary bg-primary/10';
                          case 'cancelled':
                            return 'text-destructive bg-destructive/10';
                          default:
                            return 'text-muted-foreground bg-muted/5';
                        }
                      };

                      return (
                        <div
                          key={reconciliation.id}
                          onClick={() =>
                            reconciliation.status === 'in_progress' &&
                            navigate(`/reconciliation/${reconciliation.id}`)
                          }
                          className={`p-4 rounded-2xl bg-card/60 backdrop-blur-sm hover:bg-card/80 transition-all border border-border/30 ${
                            reconciliation.status === 'in_progress'
                              ? 'cursor-pointer'
                              : 'cursor-default'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div
                                className={`p-2 rounded-xl ${getStatusColor(reconciliation.status)}`}
                              >
                                {getStatusIcon(reconciliation.status)}
                              </div>
                              <div>
                                <p className="font-semibold text-foreground">
                                  Reconciliation #{reconciliation.id.slice(0, 8)}
                                </p>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <Calendar className="h-3 w-3" />
                                  {new Date(reconciliation.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(reconciliation.status)}`}
                              >
                                {reconciliation.status.replace('_', ' ').toUpperCase()}
                              </span>
                            </div>
                          </div>

                          {reconciliation.statementBalance && (
                            <div className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-border">
                              <div>
                                <p className="text-xs text-muted-foreground">Statement Balance</p>
                                <p className="font-semibold text-foreground">
                                  {formatLocale(reconciliation.statementBalance)}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">Matched</p>
                                <p className="font-semibold text-success">
                                  {reconciliation.matchedTransactions || 0}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">Unmatched</p>
                                <p className="font-semibold text-warning">
                                  {reconciliation.unmatchedTransactions || 0}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <Button
                      variant="ghost"
                      onClick={() => onReconcile(selectedAccount)}
                      className="w-full rounded-2xl"
                    >
                      Upload New Statement →
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
