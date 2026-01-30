import { Sparkles, TrendingUp } from 'lucide-react';

interface EmptyStateProps {
  onOpenAI: () => void;
}

export function EmptyState({ onOpenAI }: EmptyStateProps) {
  return (
    <div className="bg-card rounded-2xl border border-border shadow-sm p-12 md:p-16 text-center">
      <div className="max-w-md mx-auto">
        <div className="relative w-20 h-20 mx-auto mb-6">
          <div className="absolute inset-0 bg-primary/20 rounded-2xl blur-xl"></div>
          <div className="relative w-full h-full bg-gradient-to-br from-primary/20 to-primary/10 rounded-2xl flex items-center justify-center">
            <TrendingUp className="h-10 w-10 text-primary" />
          </div>
        </div>

        <h3 className="text-2xl font-semibold text-foreground mb-3">Start Building Your Budget</h3>
        <p className="text-sm text-muted-foreground leading-relaxed mb-8">
          Search for categories above to add them manually, or let AI create a personalized budget based on your income.
        </p>

        <button
          onClick={onOpenAI}
          className="inline-flex items-center gap-2.5 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:shadow-xl hover:shadow-purple-500/30 transition-all duration-300 font-semibold text-sm"
        >
          <Sparkles className="h-5 w-5" />
          Generate Budget with AI
        </button>
      </div>
    </div>
  );
}
