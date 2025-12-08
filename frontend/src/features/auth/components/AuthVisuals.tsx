import { ReactNode } from 'react';
import { Zap, TrendingUp, Shield, PieChart, Activity, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuthVisualsProps {
  title: ReactNode;
  description: string;
  testimonial?: {
    quote: string;
    author: string;
    role: string;
  };
  stats?: ReactNode;
}

export function AuthVisuals({ title, description, testimonial, stats }: AuthVisualsProps) {
  return (
    <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white selection:bg-indigo-500/30">
      {/* Dynamic Background with Pulse Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-slate-950 to-slate-950 animate-pulse-glow" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-blue-600/10 via-slate-950 to-slate-950 animate-pulse-glow [animation-delay:2s]" />

      {/* Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />

      {/* Logo Area */}
      <div className="relative z-10 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg shadow-indigo-500/20 group">
          <Zap className="h-6 w-6 text-white transition-transform group-hover:scale-110" />
        </div>
        <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
          FMS
        </span>
      </div>

      {/* Mock Dashboard UI - Floating 3D Effect */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 mx-auto w-full max-w-[500px] perspective-[1000px]">
        {/* Main Floating Container */}
        <div className="relative rotate-[-5deg] skew-y-[5deg] transform transition-all duration-700 hover:rotate-0 hover:skew-y-0 hover:scale-[1.02]">

          {/* Main Card */}
          <div className="relative z-20 animate-float rounded-2xl border border-white/10 bg-slate-900/90 p-6 shadow-2xl backdrop-blur-xl ring-1 ring-white/5">
            {/* Glass Reflection */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />

            {/* Card Header */}
            <div className="mb-6 flex items-center justify-between">
              <div className="space-y-1">
                <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Balance</div>
                <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-slate-300 font-mono tracking-tight">
                  $84,295.00
                </div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>

            {/* Chart Area Mockup */}
            <div className="relative h-32 w-full overflow-hidden rounded-lg bg-slate-950/50 border border-white/5">
              <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-indigo-500/20" />
              {/* Grid Lines */}
              <div className="absolute inset-0 flex flex-col justify-between py-2 px-4 opacity-10">
                <div className="h-px bg-white w-full" />
                <div className="h-px bg-white w-full" />
                <div className="h-px bg-white w-full" />
              </div>

              {/* Bars */}
              <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-3 pb-0 h-full pt-4">
                {[40, 70, 45, 90, 65, 85, 50, 75, 60].map((h, i) => (
                  <div key={i} className="group relative w-full mx-1 h-full flex items-end">
                    <div
                      className="w-full rounded-t bg-gradient-to-t from-indigo-600/50 to-indigo-400/80 transition-all duration-300 group-hover:from-indigo-500 group-hover:to-indigo-300"
                      style={{ height: `${h}%` }}
                    />
                    {/* Hover tooltip effect */}
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-xs px-2 py-1 rounded border border-white/10 whitespace-nowrap z-10">
                      ${h * 240}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats Grid */}
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-white/5 p-3 border border-white/5 transition-colors hover:bg-white/10">
                <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
                  <Shield className="h-3.5 w-3.5 text-emerald-400" />
                  Security
                </div>
                <div className="text-sm font-semibold text-emerald-400 flex items-center gap-1">
                  Protected <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </div>
              </div>
              <div className="rounded-xl bg-white/5 p-3 border border-white/5 transition-colors hover:bg-white/10">
                <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
                  <PieChart className="h-3.5 w-3.5 text-indigo-400" />
                  Spending
                </div>
                <div className="text-sm font-semibold text-indigo-400">-12.5%</div>
              </div>
            </div>
          </div>

          {/* Floating Card Behind - Delayed Float */}
          <div className="absolute -right-12 -top-12 -z-10 h-48 w-48 animate-float [animation-delay:2s] rounded-2xl border border-white/5 bg-slate-800/90 p-4 shadow-xl backdrop-blur-md">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent rounded-2xl pointer-events-none" />
            <div className="mb-4 flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-orange-500/20 flex items-center justify-center border border-orange-500/20">
                <Activity className="h-4 w-4 text-orange-400" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-300">Daily Mix</div>
                <div className="text-[10px] text-slate-500">Just updated</div>
              </div>
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-slate-600" />
                  <div className="h-1.5 w-full rounded-full bg-slate-700/50 overflow-hidden">
                    <div className="h-full bg-slate-500/30 w-2/3 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Third Floating Element - Small Card */}
          <div className="absolute -left-8 -bottom-8 z-30 animate-float [animation-delay:1s] rounded-xl border border-white/10 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center border border-blue-500/20">
                <Wallet className="h-4 w-4 text-blue-400" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Savings</div>
                <div className="text-sm font-bold text-white">+$2,400</div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Bottom Content */}
      <div className="relative z-10 max-w-lg space-y-8">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-white lg:text-5xl drop-shadow-sm">
            {title}
          </h1>
          <p className="text-lg text-slate-400 leading-relaxed font-light">{description}</p>
        </div>

        {testimonial && (
          <div className="border-l-2 border-indigo-500 pl-6 backdrop-blur-sm bg-white/5 rounded-r-xl py-4 pr-4 border-y border-y-transparent border-r border-r-transparent">
            <p className="mb-4 text-lg italic text-slate-300 font-light">"{testimonial.quote}"</p>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white tracking-wide">{testimonial.author}</span>
              <span className="text-slate-500">•</span>
              <span className="text-sm text-slate-400">{testimonial.role}</span>
            </div>
          </div>
        )}

        {stats && <div className="flex items-center gap-6 pt-4">{stats}</div>}
      </div>
    </div>
  );
}
