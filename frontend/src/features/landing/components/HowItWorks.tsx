import { cn } from '@/lib/utils';
import { HOW } from '../content';
import { useShown } from './Reveal';

export function HowItWorks() {
  const { ref, shown } = useShown<HTMLOListElement>();
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="mx-auto max-w-4xl scroll-mt-14 px-4 pb-4 pt-10 sm:pt-12"
    >
      <h2
        id="how-title"
        className="text-balance text-center text-2xl font-bold tracking-tight sm:text-3xl"
      >
        {HOW.title}
      </h2>
      <ol ref={ref} className="relative mt-8 grid gap-8 sm:grid-cols-3 sm:gap-6">
        {HOW.steps.map((s, i) => (
          <li key={s.title} className="relative text-center">
            <div className="flex items-center justify-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <s.icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="px-1 text-2xl font-bold leading-none text-primary">{i + 1}</span>
            </div>
            {i < HOW.steps.length - 1 && (
              <span
                aria-hidden="true"
                style={{ left: 'calc(50% + 3.5rem)', width: 'calc(100% - 5.5rem)' }}
                className={cn(
                  'absolute top-5 hidden h-px origin-left bg-border-strong transition-transform duration-500 ease-out motion-reduce:transition-none sm:block',
                  shown ? 'scale-x-100' : 'scale-x-0',
                )}
              />
            )}
            <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
            <p className="mt-1 text-sm text-foreground">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
