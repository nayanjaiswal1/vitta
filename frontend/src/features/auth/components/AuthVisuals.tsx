import { ReactNode } from 'react';
import { Zap, TrendingUp, Shield, PieChart, Activity, Wallet, BarChart3, ArrowUpRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuthVisualsProps {
  title: ReactNode;
  description: string;
  features?: {
    icon: ReactNode;
    title: string;
    description: string;
  }[];
  testimonial?: {
    quote: string;
    author: string;
    role: string;
  };
  stats?: ReactNode;
}

export function AuthVisuals({ title, description, features, testimonial, stats }: AuthVisualsProps) {
  return (
    <div className="relative hidden w-1/2 h-full flex-col justify-between bg-slate-950 p-6 xl:p-8 text-white lg:flex selection:bg-indigo-500/30 overflow-hidden">

      {/* --- Enhanced Background Effects --- */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-indigo-900/50 via-slate-950 to-slate-950" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-violet-900/30 via-slate-950 to-slate-950" />
      <div className="absolute top-[-15%] right-[-5%] h-[600px] w-[600px] rounded-full bg-gradient-to-br from-indigo-600/15 to-violet-600/10 blur-[120px] animate-pulse-glow pointer-events-none" />
      <div className="absolute bottom-[-15%] left-[-5%] h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-blue-600/15 to-cyan-600/10 blur-[100px] animate-pulse-glow [animation-delay:4s] pointer-events-none" />
      <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 h-[400px] w-[400px] rounded-full bg-violet-600/5 blur-[80px] pointer-events-none" />

      {/* Grid pattern with improved visibility */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808010_1px,transparent_1px),linear-gradient(to_bottom,#80808010_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_70%_50%_at_50%_50%,#000_40%,transparent_100%)] pointer-events-none" />

      {/* --- Header with enhanced styling --- */}
      <div className="relative z-30 flex items-center gap-3">
        <div className="relative group">
          {/* Glow effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-violet-500 rounded-xl blur opacity-40 group-hover:opacity-60 transition-opacity duration-300" />
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 shadow-lg shadow-indigo-500/30 ring-1 ring-white/20 transition-transform duration-300 hover:scale-105">
            <Zap className="h-5 w-5 text-white drop-shadow-lg" />
          </div>
        </div>
        <div className="flex flex-col">
          <span className="text-xl font-bold tracking-tight text-white">FMS</span>
          <span className="text-[10px] font-medium text-indigo-300/80 tracking-widest uppercase">Finance Manager</span>
        </div>
      </div>

      {/* --- Main Visual (Enhanced Dashboard Preview) --- */}
      <div className="relative z-10 flex flex-1 items-center justify-center perspective-[1200px] py-4">
        <div className="relative w-full max-w-[340px] xl:max-w-[400px] transform transition-all duration-700 hover:scale-[1.02] scale-90 xl:scale-100">

          {/* Main Dashboard Card */}
          <div className="relative z-20 animate-float rounded-2xl border border-white/15 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-slate-800/80 p-6 shadow-2xl shadow-indigo-950/60 backdrop-blur-xl ring-1 ring-white/10">
            {/* Card shine effect */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/10 via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-indigo-500/5 via-transparent to-transparent pointer-events-none" />

            {/* Balance Section */}
            <div className="mb-5 flex items-start justify-between">
              <div>
                <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <BarChart3 className="h-3.5 w-3.5 text-indigo-400" />
                  Total Balance
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-white tracking-tight font-mono bg-gradient-to-r from-white to-white/80 bg-clip-text">
                    $84,295
                  </span>
                  <span className="text-lg font-medium text-slate-400 font-mono">.00</span>
                </div>
              </div>
              <div className="relative group">
                <div className="absolute -inset-1 bg-emerald-500/20 rounded-xl blur-sm group-hover:blur transition-all" />
                <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 text-emerald-400 border border-emerald-500/30 shadow-lg shadow-emerald-500/10 transition-transform duration-300 group-hover:scale-110">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Enhanced Chart */}
            <div className="relative h-32 w-full mb-5 rounded-xl bg-slate-800/40 p-3 border border-white/5">
              <div className="absolute inset-x-3 top-3 bottom-3 flex flex-col justify-between pointer-events-none">
                {[0, 1, 2].map(i => (
                  <div key={i} className="h-px w-full border-t border-dashed border-slate-600/30" />
                ))}
              </div>

              <div className="relative h-full flex items-end justify-between gap-2 px-1">
                {[40, 70, 50, 95, 65, 88, 55, 78, 62, 85].map((h, i) => (
                  <div key={i} className="group relative w-full h-full flex items-end">
                    <div
                      className="w-full rounded-t transition-all duration-500 ease-out origin-bottom group-hover:scale-y-110"
                      style={{
                        height: `${h}%`,
                        background: `linear-gradient(to top, rgba(99, 102, 241, ${0.3 + i * 0.05}), rgba(139, 92, 246, ${0.6 + i * 0.04}))`
                      }}
                    />
                    {/* Tooltip dot on hover */}
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-violet-400 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg shadow-violet-400/50" />
                  </div>
                ))}
              </div>
            </div>

            {/* Stats Row */}
            <div className="flex gap-3">
              <div className="flex-1 rounded-xl bg-gradient-to-br from-white/8 to-white/4 p-3.5 border border-white/10 transition-all duration-300 hover:bg-white/12 hover:border-white/20 group/stat">
                <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <Shield className="h-3.5 w-3.5 text-emerald-400 transition-all group-hover/stat:rotate-12 group-hover/stat:scale-110" />
                  Security
                </div>
                <div className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Protected
                </div>
              </div>
              <div className="flex-1 rounded-xl bg-gradient-to-br from-white/8 to-white/4 p-3.5 border border-white/10 transition-all duration-300 hover:bg-white/12 hover:border-white/20 group/stat">
                <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <PieChart className="h-3.5 w-3.5 text-rose-400 transition-all group-hover/stat:rotate-12" />
                  Expenses
                </div>
                <div className="text-sm font-bold text-rose-400 flex items-center gap-1">
                  <ArrowUpRight className="h-3.5 w-3.5 rotate-180" />
                  -12.5%
                </div>
              </div>
            </div>
          </div>

          {/* Floating Activity Card */}
          <div className="absolute -right-4 -top-4 z-10 h-40 w-40 animate-float [animation-delay:2s] rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/95 to-slate-900/90 p-4 shadow-xl shadow-black/30 backdrop-blur-lg rotate-3 hover:rotate-2 transition-transform">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-orange-500/5 via-transparent to-transparent pointer-events-none" />
            <div className="space-y-3 relative">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-orange-500/30 to-amber-500/20 flex items-center justify-center border border-orange-500/30 shadow-lg shadow-orange-500/10">
                  <Activity className="h-4.5 w-4.5 text-orange-400" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-white">Activity</div>
                  <div className="text-[9px] text-orange-400/80 font-medium">Live Feed</div>
                </div>
              </div>
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-orange-400 to-amber-400 animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                    <div className="h-1.5 flex-1 rounded-full bg-gradient-to-r from-slate-600/70 to-slate-700/50" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Floating Savings Card */}
          <div className="absolute -left-2 bottom-8 z-30 animate-float [animation-delay:1.5s] rounded-xl border border-white/15 bg-gradient-to-br from-slate-900/98 to-slate-800/95 p-3.5 shadow-2xl shadow-black/40 backdrop-blur-lg -rotate-2 ring-1 ring-white/10 hover:rotate-0 transition-transform">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-500/5 via-transparent to-transparent pointer-events-none" />
            <div className="flex items-center gap-3.5 relative">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-500/30 to-cyan-500/20 flex items-center justify-center border border-blue-500/30 shadow-lg shadow-blue-500/10">
                <Wallet className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Monthly Savings</div>
                <div className="text-base font-bold text-white flex items-center gap-1.5">
                  <span className="text-emerald-400">+</span>
                  <span className="font-mono">$2,400.00</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- Footer Text with Enhanced Styling --- */}
      <div className="relative z-30 space-y-3 xl:space-y-5 max-w-lg">
        <div className="space-y-2 xl:space-y-3">
          <div className="text-xl xl:text-2xl font-bold leading-tight tracking-tight text-white">
            <div className="drop-shadow-lg">{title}</div>
          </div>
          <p className="text-xs xl:text-sm text-slate-300/90 leading-relaxed max-w-sm">
            {description}
          </p>
        </div>

        {features && features.length > 0 && (
          <div className="flex flex-wrap gap-2 xl:gap-2.5 border-t border-white/10 pt-3 xl:pt-4">
            {features.map((feature, idx) => (
              <div
                key={idx}
                className="group flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-white/8 to-white/4 rounded-lg border border-white/10 hover:border-white/20 hover:bg-white/12 transition-all duration-300"
              >
                <span className="text-indigo-300 group-hover:text-indigo-200 transition-colors">{feature.icon}</span>
                <span className="text-[11px] font-semibold text-white/90 group-hover:text-white transition-colors">{feature.title}</span>
              </div>
            ))}
          </div>
        )}

        {(testimonial || stats) && (
          <div className={cn("pt-3 xl:pt-4 border-t border-white/10", features ? "" : "")}>
            {testimonial && (
              <div className="flex items-center gap-4 bg-white/5 rounded-lg p-3 border border-white/5">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {/* Avatar stack */}
                  <div className="flex -space-x-2 shrink-0">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="w-7 h-7 rounded-full border-2 border-slate-900 bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center"
                      >
                        <span className="text-[9px] font-bold text-white">{String.fromCharCode(64 + i)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="min-w-0">
                    <div className="flex text-amber-400 gap-0.5 text-[10px]">
                      {[1, 2, 3, 4, 5].map(i => <span key={i}>★</span>)}
                    </div>
                    <p className="text-[11px] text-slate-300 font-medium truncate">"{testimonial.quote.slice(0, 50)}..."</p>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap font-medium bg-white/5 px-2 py-1 rounded">— {testimonial.author}</span>
              </div>
            )}
            {stats && !testimonial && (
              <div className="flex items-center gap-4 bg-white/5 rounded-lg p-3 border border-white/5">
                {stats}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
