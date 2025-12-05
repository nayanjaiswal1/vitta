import { Edit, Trash2, GitCompare, Clock, CheckCircle, ArrowRight } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

interface AccountGridCardProps {
    account: any;
    onEdit: (account: any) => void;
    onDelete: (id: string, name: string) => void;
    onReconcile: (account: any) => void;
    getAccountIcon: (type: string) => any;
    getAccountTypeColor: (type: string) => string;
}

export function AccountGridCard({
    account,
    onEdit,
    onDelete,
    onReconcile,
    getAccountIcon,
    getAccountTypeColor,
}: AccountGridCardProps) {
    const { symbol } = useCurrency();
    const Icon = getAccountIcon(account.type);
    const colorClass = getAccountTypeColor(account.type);

    const getReconciliationBadge = (status: string, lastReconciledAt?: string) => {
        if (status === 'in_progress') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium rounded-full bg-primary/10 text-primary border border-primary/20">
                    <Clock className="w-3 h-3" />
                    In Progress
                </span>
            );
        }
        if (status === 'reconciled' && lastReconciledAt) {
            return (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium rounded-full bg-success/10 text-success border border-success/20">
                    <CheckCircle className="w-3 h-3" />
                    Reconciled
                </span>
            );
        }
        return null;
    };

    return (
        <div
            onClick={() => onEdit(account)}
            className="group relative flex flex-col justify-between rounded-2xl bg-card border border-border/50 p-4 shadow-sm transition-all duration-300 hover:shadow-md hover:border-primary/20 cursor-pointer h-full overflow-hidden"
        >
            {/* Hover Gradient Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-primary/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />

            {/* Header: Icon + Name + Actions */}
            <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className={`rounded-xl p-2 flex-shrink-0 ${colorClass} bg-opacity-10 transition-transform duration-300 group-hover:scale-110`}>
                        <Icon className={`h-4.5 w-4.5 ${colorClass.replace('bg-', 'text-')}`} />
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-foreground truncate leading-tight group-hover:text-primary transition-colors">
                            {account.name}
                        </h3>
                        <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium mt-0.5">
                            {account.type}
                        </p>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-2 group-hover:translate-x-0">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit(account);
                        }}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                        title="Edit"
                    >
                        <Edit className="h-3.5 w-3.5" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(account.id, account.name);
                        }}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                        title="Delete"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            </div>

            {/* Balance */}
            <div className="relative mt-4">
                <p className="text-xl font-bold text-foreground tracking-tight font-mono">
                    {symbol()}{Number(account.balance).toFixed(2)}
                </p>
                <div className="flex items-center justify-between mt-1.5">
                    <p className="text-xs text-muted-foreground font-medium">Current Balance</p>
                    {account.currency && account.currency !== 'USD' && (
                        <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-md border border-border/50">
                            {account.currency}
                        </span>
                    )}
                </div>
            </div>

            {/* Footer: Reconcile Status & Action */}
            <div className="relative mt-4 pt-4 border-t border-border/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {getReconciliationBadge(account.reconciliationStatus, account.lastReconciledAt)}
                    {!account.reconciliationStatus && account.lastReconciledAt && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(account.lastReconciledAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                    )}
                </div>

                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onReconcile(account);
                    }}
                    className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 hover:bg-primary/5 px-3 py-1.5 rounded-lg transition-colors"
                >
                    <GitCompare className="w-3.5 h-3.5" />
                    Reconcile
                </button>
            </div>
        </div>
    );
}
