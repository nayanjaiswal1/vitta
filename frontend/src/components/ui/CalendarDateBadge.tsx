export function CalendarDateBadge({ date }: { date: string | Date }) {
  const d = new Date(date);
  const month = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const full = d.toLocaleDateString('en-US', { dateStyle: 'medium' });

  return (
    <time
      dateTime={d.toISOString().slice(0, 10)}
      title={`${weekday}, ${full}`}
      className="flex w-10 shrink-0 flex-col overflow-hidden rounded-md border border-border bg-card"
    >
      <span
        aria-hidden="true"
        className="bg-primary py-0.5 text-center text-[10px] font-bold leading-tight text-primary-foreground"
      >
        {month}
      </span>
      <span
        aria-hidden="true"
        className="py-1 text-center text-lg font-extrabold leading-none text-foreground"
      >
        {d.getDate()}
      </span>
      <span className="sr-only">{`${weekday}, ${full}`}</span>
    </time>
  );
}
