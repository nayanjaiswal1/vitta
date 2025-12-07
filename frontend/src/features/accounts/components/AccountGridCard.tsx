import { Edit, Trash2, GitCompare, Clock, CheckCircle, ArrowRight } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

interface AccountGridCardProps {
    account: any;
    index: number;
    onEdit: (account: any) => void;
    onDelete: (id: string, name: string) => void;
    onReconcile: (account: any) => void;
    getAccountIcon: (type: string) => any;
}

export function AccountGridCard({
    account,
    index,
    onEdit,
    onDelete,
    onReconcile,
    getAccountIcon,
}: AccountGridCardProps) {



    const { symbol, formatLocale } = useCurrency();
    const Icon = getAccountIcon(account.type);

    const getCardStyle = (idx: number) => {
        const styles = [
            // Black/Dark (Center card in image)
            {
                bg: 'bg-gradient-to-br from-gray-800 via-gray-900 to-black',
                text: 'text-white',
                subtext: 'text-gray-400',
                decoration: 'from-white/5 to-transparent'
            },
            // Pink/Rose (Left card in image)
            {
                bg: 'bg-gradient-to-br from-pink-400 via-rose-400 to-rose-500',
                text: 'text-white',
                subtext: 'text-rose-100',
                decoration: 'from-white/10 to-transparent'
            },
            // Teal/Emerald (Right card in image)
            {
                bg: 'bg-gradient-to-br from-teal-500 via-emerald-500 to-emerald-600',
                text: 'text-white',
                subtext: 'text-emerald-100',
                decoration: 'from-white/10 to-transparent'
            },
            // Blue/Indigo
            {
                bg: 'bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700',
                text: 'text-white',
                subtext: 'text-blue-100',
                decoration: 'from-white/10 to-transparent'
            },
            // Purple/Violet
            {
                bg: 'bg-gradient-to-br from-violet-500 via-purple-500 to-purple-600',
                text: 'text-white',
                subtext: 'text-purple-100',
                decoration: 'from-white/10 to-transparent'
            }
        ];
        return styles[idx % styles.length];
    };

    const style = getCardStyle(index);

    const getReconciliationBadge = (status: string, lastReconciledAt?: string) => {
        if (status === 'in_progress') {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full bg-white/20 text-white backdrop-blur-md border border-white/10">
                    <Clock className="w-3 h-3" />
                    Pending
                </span>
            );
        }
        if (status === 'reconciled' && lastReconciledAt) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full bg-emerald-400/20 text-emerald-100 backdrop-blur-md border border-emerald-400/20">
                    <CheckCircle className="w-3 h-3" />
                    Done
                </span>
            );
        }
        return null;
    };

    return (
        <div
            onClick={() => onEdit(account)}
            className="group relative w-full aspect-[1.586/1] rounded-2xl transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl cursor-pointer perspective-1000"
        >
            {/* Card Container */}
            <div className={`absolute inset-0 ${style.bg} rounded-2xl shadow-xl overflow-hidden`}>

                {/* Decorative Curves/Circles */}
                <div className={`absolute -top-[50%] -right-[50%] w-[100%] h-[100%] rounded-full bg-gradient-to-b ${style.decoration} blur-2xl opacity-40`} />
                <div className={`absolute top-[20%] -left-[20%] w-[80%] h-[80%] rounded-full bg-gradient-to-t ${style.decoration} blur-2xl opacity-30`} />

                {/* Glass Texture */}
                <div className="absolute inset-0 bg-white/5 mix-blend-overlay" />

                {/* Content */}
                <div className="relative h-full p-6 flex flex-col justify-between z-10">

                    {/* Top Row: Type & Icon */}
                    <div className="flex justify-between items-start">
                        <span className={`text-sm font-medium tracking-wider uppercase opacity-80 ${style.text}`}>
                            {account.type}
                        </span>
                        <div className="flex gap-2">
                            {/* Action Buttons (Hidden by default) */}
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onEdit(account);
                                    }}
                                    className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
                                >
                                    <Edit className="h-3.5 w-3.5 text-white" />
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDelete(account.id, account.name);
                                    }}
                                    className="p-1.5 bg-white/20 hover:bg-red-500/40 rounded-lg transition-colors"
                                >
                                    <Trash2 className="h-3.5 w-3.5 text-white" />
                                </button>
                            </div>
                            <Icon className={`h-6 w-6 ${style.text} opacity-90`} />
                        </div>
                    </div>

                    {/* Middle: Chip & Balance */}
                    <div className="flex flex-col gap-4">
                        {/* EMV Chip Simulation */}
                        <div className="w-10 h-8 rounded-md bg-gradient-to-br from-yellow-200 via-yellow-400 to-yellow-600 shadow-sm border border-yellow-300/50 flex items-center justify-center overflow-hidden relative">
                            <div className="absolute inset-0 border-[0.5px] border-black/10 rounded-md" />
                            <div className="w-full h-[1px] bg-black/10 absolute top-1/2 -translate-y-1/2" />
                            <div className="h-full w-[1px] bg-black/10 absolute left-1/2 -translate-x-1/2" />
                        </div>

                        {/* Balance (Prominent) */}
                        <div>
                            <p className={`text-3xl font-bold tracking-tight ${style.text} drop-shadow-md`}>
                                {formatLocale(account.balance)}
                            </p>
                        </div>
                    </div>

                    {/* Bottom Row: Details */}
                    <div className="flex justify-between items-end">
                        <div className="flex flex-col gap-0.5">
                            <p className={`text-xs font-medium uppercase tracking-widest opacity-70 ${style.text}`}>
                                {account.name}
                            </p>
                            <p className={`font-mono text-sm tracking-widest opacity-90 ${style.text} flex items-center gap-2`}>
                                <span>••••</span>
                                <span>••••</span>
                                <span>••••</span>
                                <span>{account.id.slice(-4) || '0000'}</span>
                            </p>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                            {/* Reconcile Button/Badge */}
                            {getReconciliationBadge(account.reconciliationStatus, account.lastReconciledAt)}

                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onReconcile(account);
                                }}
                                className="opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 text-[10px] font-bold uppercase tracking-wider bg-white/20 hover:bg-white/30 px-3 py-1 rounded-md text-white backdrop-blur-sm"
                            >
                                Reconcile
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
