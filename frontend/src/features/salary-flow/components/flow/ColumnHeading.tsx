/** Title, total and its share of the salary, in the same order as every other dashboard card. */
export function ColumnHeading({
  title,
  total,
  pct,
}: {
  title: string;
  total: string;
  pct: number;
}) {
  return (
    <div className="mb-3">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 text-xl font-bold tracking-tight tabular-nums">{total}</p>
      <p className="text-xs text-muted-foreground">{Math.round(pct)}% of salary</p>
    </div>
  );
}
