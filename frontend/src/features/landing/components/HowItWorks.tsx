import { HOW } from '../content';

/** Heading beside a ruled list, like entries in a ledger. */
export function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="mx-auto grid max-w-4xl scroll-mt-14 gap-6 px-4 py-12 sm:py-16 lg:grid-cols-[2fr_3fr] lg:gap-12"
    >
      <h2 id="how-title" className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
        {HOW.title}
      </h2>
      <ol className="divide-y divide-border border-y border-border">
        {HOW.steps.map((s) => (
          <li key={s.title} className="py-4">
            <h3 className="text-base font-semibold">{s.title}</h3>
            <p className="mt-1 text-sm text-foreground">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
