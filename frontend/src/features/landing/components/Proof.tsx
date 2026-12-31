import { PROOF } from '../content';

export function Proof() {
  return (
    <section aria-label="Facts" className="mx-auto max-w-4xl px-4">
      <ul className="grid grid-cols-2 gap-8 border-y border-border py-8 sm:grid-cols-4">
        {PROOF.map((p) => (
          <li key={p.unit}>
            <p className="text-3xl font-bold tracking-tight text-primary">
              <span className="amount">{p.n}</span>
              <span className="ml-2 text-base font-semibold text-foreground">{p.unit}</span>
            </p>
            <p className="mt-1 text-sm text-foreground">{p.label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
