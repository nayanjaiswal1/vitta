import { useEffect, useState } from 'react';
import { FileType2, Layers, Undo2, Bot } from 'lucide-react';
import { PROOF } from '../content';
import { floatStyle } from './Decor';
import { useShown } from './Reveal';

const ICONS = [FileType2, Layers, Undo2, Bot] as const;
const COUNT_MS = 900;

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts 0 to `target` once when `run` turns true. Reduced motion shows the final number. */
function useCountUp(target: number, run: boolean) {
  const [value, setValue] = useState(() => (prefersReduced() ? target : 0));

  useEffect(() => {
    if (!run || prefersReduced()) {
      if (run) setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / COUNT_MS, 1);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, target]);

  return value;
}

function Fact({
  item,
  run,
  Icon,
  index,
}: {
  item: (typeof PROOF)[number];
  run: boolean;
  Icon: (typeof ICONS)[number];
  index: number;
}) {
  const value = useCountUp(item.n, run);
  return (
    <li>
      <span
        style={floatStyle(index)}
        className="motion-safe:animate-float mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"
      >
        <Icon aria-hidden="true" className="h-6 w-6" />
      </span>
      <p className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
        <span className="amount">{value}</span>
        <span className="ml-2 text-base font-semibold text-foreground">{item.unit}</span>
      </p>
      <p className="mt-2 text-sm text-foreground">{item.label}</p>
    </li>
  );
}

export function Proof() {
  const { ref, shown } = useShown<HTMLUListElement>();
  return (
    <section aria-label="Facts" className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <ul
        ref={ref}
        className="grid grid-cols-2 gap-8 border-y border-border py-14 text-center sm:grid-cols-4"
      >
        {PROOF.map((p, i) => (
          <Fact key={p.unit} item={p} run={shown} Icon={ICONS[i]} index={i} />
        ))}
      </ul>
    </section>
  );
}
