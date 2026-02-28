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
          className="group relative overflow-hidden rounded-2xl bg-card p-4 shadow-card border border-border/50 transition-all duration-300 hover:shadow-card hover:-translate-y-1 cursor-pointer"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-primary/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{stat.title}</p>
              <p className="mt-1 text-2xl font-bold text-foreground tracking-tight">{stat.value}</p>
            </div>
            <div
              className={`rounded-xl p-2.5 ${stat.color} bg-opacity-10 transition-transform duration-300 group-hover:scale-110`}
            >
              <stat.icon className={`h-5 w-5 ${stat.color.replace('bg-', 'text-')}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
