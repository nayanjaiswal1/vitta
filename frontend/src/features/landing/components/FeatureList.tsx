import { FEATURES } from '../content';

/** The smaller features as ruled rows, so they read as a list and not as ten equal cards. */
export function FeatureList() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="mx-auto max-w-4xl scroll-mt-14 px-4 py-12 sm:py-16"
    >
      <h2
        id="features-title"
        className="text-balance text-3xl font-bold tracking-tight sm:text-4xl"
      >
        {FEATURES.title}
      </h2>
      <dl className="mt-8 border-t border-border">
        {FEATURES.items.map((f) => (
          <div
            key={f.title}
            className="grid gap-1 border-b border-border py-4 sm:grid-cols-[2fr_3fr] sm:gap-8"
          >
            <dt className="text-base font-semibold text-foreground">{f.title}</dt>
            <dd className="text-base text-muted-foreground">{f.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
