import { LucideIcon } from 'lucide-react';

interface StatCard {
  title: string;
  value: string;
  icon: LucideIcon;
  color: string;
  onClick: () => void;
}

interface StatCardsProps {
  cards: StatCard[];
}

export function StatCards({ cards }: StatCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((stat) => (
        <div
          key={stat.title}
          onClick={stat.onClick}
          className="group cursor-pointer rounded-card border border-border bg-card p-4 shadow-card transition-colors hover:bg-card-hover hover:border-border-strong"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{stat.title}</p>
              <p className="mt-1 text-2xl font-bold text-foreground tracking-tight">{stat.value}</p>
            </div>
            <div className={`rounded-xl p-2.5 ${stat.color} bg-opacity-10`}>
              <stat.icon className={`h-5 w-5 ${stat.color.replace('bg-', 'text-')}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
