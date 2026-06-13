import { ColumnConfig } from '@components/table';
import { getCurrencySymbol } from '@/stores/preferencesStore';

export const getImportPreviewColumns = (): ColumnConfig[] => [
  {
    key: 'date',
    label: 'Date',
    sortable: true,
    render: (value) => <span className="text-sm text-foreground">{value}</span>,
  },
  {
    key: 'description',
    label: 'Description',
    sortable: true,
    render: (value) => <span className="text-sm text-foreground">{value}</span>,
  },
  {
    key: 'amount',
    label: 'Amount',
    sortable: true,
    align: 'right',
    render: (value) => (
      <span className="text-sm text-foreground">
        {getCurrencySymbol()}
        {Number(value).toFixed(2)}
      </span>
    ),
  },
  {
    key: 'type',
    label: 'Type',
    sortable: true,
    render: (value) => (
      <span
        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
          value === 'income' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
        }`}
      >
        {value}
      </span>
    ),
  },
];
