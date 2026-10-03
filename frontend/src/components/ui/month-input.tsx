import { useState } from 'react';
import { addYears, format, parse } from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const VALUE_FORMAT = 'yyyy-MM';
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1));

interface MonthInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  'aria-label'?: string;
}

export function MonthInput({ value, onChange, className, ...props }: MonthInputProps) {
  const [open, setOpen] = useState(false);
  const selected = parse(value, VALUE_FORMAT, new Date());
  const [year, setYear] = useState(selected);
  const valid = !Number.isNaN(selected.getTime());

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next && valid) setYear(selected);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn('w-40 justify-between font-medium', className)}
          {...props}
        >
          {valid ? format(selected, 'MMMM yyyy') : 'Select month'}
          <Calendar className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="end">
        <div className="mb-3 flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous year"
            onClick={() => setYear(addYears(year, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold">{year.getFullYear()}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next year"
            onClick={() => setYear(addYears(year, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {MONTHS.map((m) => {
            const next = format(new Date(year.getFullYear(), m.getMonth(), 1), VALUE_FORMAT);
            return (
              <Button
                key={next}
                variant={next === value ? 'default' : 'ghost'}
                size="sm"
                onClick={() => {
                  onChange(next);
                  setOpen(false);
                }}
              >
                {format(m, 'MMM')}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
