import { format } from 'date-fns';
import { Edit, Trash2, GitMerge, Undo, History, ExternalLink, Tag } from 'lucide-react';
import { ColumnConfig } from '@components/table';
import { getCurrencySymbol } from '@/stores/preferencesStore';
import { QuickMarkDropdown } from '../components/QuickMarkDropdown';
import { Button } from '@/components/ui/button';

export const getTransactionColumns = (
  getCategoryName: (id: string) => string,
  getAccountName: (id: string) => string,
  onEdit: (transaction: any) => void,
  onDelete: (id: string) => void,
  onHistory?: (transaction: any) => void,
  onUnmerge?: (id: string) => void,
  getMergedCount?: (id: string) => Promise<number>,
): ColumnConfig[] => [
  {
    key: 'date',
    label: 'Date',
    sortable: true,
    render: (value) => format(new Date(value), 'MMM dd, yyyy'),
    width: '120px',
  },
  {
    key: 'description',
    label: 'Description',
    sortable: true,
    render: (value, row) => (
      <div>
        <div className="flex items-center gap-2">
          <div className="text-sm font-medium text-foreground">{value}</div>
          {row.sourceType && row.sourceType !== 'manual' && row.sourceId && (
            <ExternalLink className="w-3 h-3 text-primary" title="Click to view source" />
          )}
          {row.lineItems && row.lineItems.length > 0 && (
            <span
              className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
              title={`${row.lineItems.length} items`}
            >
              {row.lineItems.length} items
            </span>
          )}
          {row.isMerged && (
            <span
              className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
              title="This transaction has been merged"
            >
              Merged
            </span>
          )}
          {row.mergedIntoId && (
            <span
              className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground"
              title="Part of merged transaction"
            >
              Merged Into
            </span>
          )}
        </div>
        {row.notes && <div className="text-sm text-muted-foreground">{row.notes}</div>}
      </div>
    ),
  },
  {
    key: 'categoryId',
    label: 'Category',
    sortable: true,
    render: (value) => (
      <span className="text-sm text-muted-foreground">{getCategoryName(value)}</span>
    ),
    width: '150px',
  },
  {
    key: 'accountId',
    label: 'Account',
    sortable: true,
    render: (value) => (
      <span className="text-sm text-muted-foreground">{getAccountName(value)}</span>
    ),
    width: '150px',
  },
  {
    key: 'amount',
    label: 'Amount',
    sortable: true,
    align: 'right',
    render: (value, row) => (
      <span
        className={`text-sm font-semibold ${
          row.type === 'income' ? 'text-success' : 'text-destructive'
        }`}
      >
        {row.type === 'income' ? '+' : '-'}
        {getCurrencySymbol()}
        {Number(value).toFixed(2)}
      </span>
    ),
    width: '120px',
  },
  {
    key: 'actions',
    label: 'Actions',
    align: 'right',
    render: (_, row) => (
      <div className="flex justify-end gap-2">
        <QuickMarkDropdown transaction={row} variant="icon" />
        {row.isMerged && onUnmerge && (
          <Button
            onClick={() => onUnmerge(row.id)}
            variant="ghost"
            size="icon"
            title="Unmerge this transaction"
            className="text-warning hover:bg-warning/10 hover:text-warning"
          >
            <Undo className="h-4 w-4" />
          </Button>
        )}
        {onHistory && (
          <Button
            onClick={() => onHistory(row)}
            variant="ghost"
            size="icon"
            title="View transaction history"
            className="text-accent-foreground hover:text-accent-foreground/80"
          >
            <History className="h-4 w-4" />
          </Button>
        )}
        <Button
          onClick={() => onEdit(row)}
          variant="ghost"
          size="icon"
          className="text-primary hover:bg-primary/10 hover:text-primary"
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          onClick={() => onDelete(row.id)}
          variant="ghost"
          size="icon"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    ),
    width: '200px',
  },
];
