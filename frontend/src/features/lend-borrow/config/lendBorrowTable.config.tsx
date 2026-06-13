import { format } from 'date-fns';
import { Edit, Trash2, CheckCircle, Clock, AlertCircle, Users } from 'lucide-react';
import { ColumnConfig } from '@components/table';
import { getCurrencySymbol } from '@/stores/preferencesStore';
import { Button } from '@/components/ui/button';

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'settled':
      return <CheckCircle className="h-5 w-5 text-success" />;
    case 'partial':
      return <Clock className="h-5 w-5 text-warning" />;
    case 'pending':
      return <AlertCircle className="h-5 w-5 text-destructive" />;
    default:
      return null;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'settled':
      return 'text-success';
    case 'partial':
      return 'text-warning';
    case 'pending':
      return 'text-destructive';
    default:
      return 'text-muted-foreground';
  }
};

export const getLendBorrowColumns = (
  onEdit: (record: any) => void,
  onDelete: (id: string) => void,
  onRecordPayment: (record: any) => void,
  onConvertToGroup?: (record: any) => void,
): ColumnConfig[] => [
  {
    key: 'type',
    label: 'Type',
    sortable: true,
    render: (value) => (
      <span
        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
          value === 'lend' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
        }`}
      >
        {value === 'lend' ? 'Lend' : 'Borrow'}
      </span>
    ),
    width: '100px',
  },
  {
    key: 'personName',
    label: 'Person',
    sortable: true,
    render: (value, row) => (
      <div>
        <div className="text-sm font-medium text-foreground">{value}</div>
        {row.description && <div className="text-sm text-muted-foreground">{row.description}</div>}
      </div>
    ),
  },
  {
    key: 'amount',
    label: 'Amount',
    sortable: true,
    render: (value) => (
      <span className="text-sm text-foreground">
        {getCurrencySymbol()}
        {Number(value).toFixed(2)}
      </span>
    ),
    width: '120px',
  },
  {
    key: 'amountPaid',
    label: 'Paid',
    sortable: true,
    render: (value) => (
      <span className="text-sm text-foreground">
        {getCurrencySymbol()}
        {Number(value || 0).toFixed(2)}
      </span>
    ),
    width: '120px',
  },
  {
    key: 'amountRemaining',
    label: 'Remaining',
    sortable: true,
    render: (value) => (
      <span className="text-sm font-semibold text-foreground">
        {getCurrencySymbol()}
        {Number(value || 0).toFixed(2)}
      </span>
    ),
    width: '120px',
  },
  {
    key: 'status',
    label: 'Status',
    sortable: true,
    render: (value) => (
      <div className="flex items-center gap-2">
        {getStatusIcon(value)}
        <span className={`text-sm font-medium capitalize ${getStatusColor(value)}`}>{value}</span>
      </div>
    ),
    width: '120px',
  },
  {
    key: 'dueDate',
    label: 'Due Date',
    sortable: true,
    render: (value) => (
      <span className="text-sm text-muted-foreground">
        {value ? format(new Date(value), 'MMM dd, yyyy') : 'No due date'}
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
        {row.status !== 'settled' && !row.convertedToGroup && (
          <>
            <Button
              onClick={() => onRecordPayment(row)}
              variant="link"
              size="sm"
              className="h-auto p-0 text-success hover:text-success"
            >
              Record Payment
            </Button>
            {onConvertToGroup && (
              <Button
                onClick={() => onConvertToGroup(row)}
                variant="link"
                size="sm"
                className="h-auto p-0 text-accent hover:text-accent/80"
                title="Convert to shared expense group"
              >
                <Users className="h-4 w-4" />
                <span>Convert</span>
              </Button>
            )}
          </>
        )}
        {row.convertedToGroup && (
          <span className="text-sm text-muted-foreground italic">Converted to Group</span>
        )}
        <Button
          onClick={() => onEdit(row)}
          variant="ghost"
          size="icon"
          disabled={row.convertedToGroup}
          className="h-8 w-8"
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          onClick={() => onDelete(row.id)}
          variant="ghost"
          size="icon"
          disabled={row.convertedToGroup}
          className="h-8 w-8 text-destructive hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    ),
    width: '280px',
  },
];
