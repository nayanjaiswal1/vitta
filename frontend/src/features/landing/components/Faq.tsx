import { HelpCircle, Minus, Plus } from 'lucide-react';
import { FAQ } from '../content';

export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="mx-auto max-w-2xl scroll-mt-14 px-4 py-12 sm:py-16"
    >
      <h2 id="faq-title" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
        <HelpCircle
          aria-hidden="true"
          className="mr-3 inline h-8 w-8 text-primary sm:h-12 sm:w-12"
        />
        Questions.
      </h2>
      <div className="mt-10 divide-y divide-border border-y border-border">
        {FAQ.map((f) => (
          <details key={f.q} className="group">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-medium [&::-webkit-details-marker]:hidden">
              {f.q}
              <Plus
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-muted-foreground group-open:hidden"
              />
              <Minus
                aria-hidden="true"
                className="hidden h-5 w-5 shrink-0 text-primary group-open:block"
              />
            </summary>
            <p className="pb-4 text-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
