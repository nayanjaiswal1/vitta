import { useState } from 'react';
import { CheckCircle, X, Edit2, DollarSign, Calendar, Tag, Hash, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TransactionConfirmationProps {
  parsedData: {
    amount?: number;
    currency?: string;
    description?: string;
    mentions?: string[];
    hashtags?: string[];
    date?: Date;
    linkedEntities?: Array<{
      type: string;
      name: string;
      originalReference: string;
    }>;
  };
  onConfirm: (data: TransactionConfirmationProps['parsedData']) => void;
  onCancel: () => void;
  onEdit: (field: string, value: string | number) => void;
}

export default function TransactionConfirmation({
  parsedData,
  onConfirm,
  onCancel,
  onEdit,
}: TransactionConfirmationProps) {
  const [editMode, setEditMode] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string | number>('');

  const handleStartEdit = (field: string, currentValue: string | number | undefined) => {
    setEditMode(field);
    setEditValue(currentValue);
  };

  const handleSaveEdit = (field: string) => {
    onEdit(field, editValue);
    setEditMode(null);
  };

  const handleCancelEdit = () => {
    setEditMode(null);
    setEditValue('');
  };

  const formatDate = (date?: Date) => {
    if (!date) return 'Today';
    const dateObj = new Date(date);
    return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="bg-background rounded-lg border border-border p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-success" />
          Confirm Transaction
        </h3>
        <Button
          onClick={onCancel}
          variant="ghost"
          size="icon"
          className="h-7 w-7"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Amount */}
      <div className="flex items-center justify-between group">
        <div className="flex items-center gap-2 flex-1">
          <DollarSign className="w-4 h-4 text-muted-foreground" />
          {editMode === 'amount' ? (
            <input
              type="number"
              value={editValue}
              onChange={(e) => setEditValue(parseFloat(e.target.value))}
              className="px-2 py-1 border rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-muted/10 border-border"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveEdit('amount');
                if (e.key === 'Escape') handleCancelEdit();
              }}
            />
          ) : (
            <span className="font-semibold text-lg text-foreground">
              {parsedData.currency || '₹'}
              {parsedData.amount?.toFixed(2) || '0.00'}
            </span>
          )}
        </div>
        {editMode === 'amount' ? (
          <div className="flex gap-1">
            <Button
              onClick={() => handleSaveEdit('amount')}
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-success hover:text-success"
            >
              <CheckCircle className="w-4 h-4" />
            </Button>
            <Button
              onClick={handleCancelEdit}
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => handleStartEdit('amount', parsedData.amount)}
            variant="ghost"
            size="icon"
            className="h-6 w-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground"
          >
            <Edit2 className="w-3 h-3" />
          </Button>
        )}
      </div>

      {/* Description */}
      {parsedData.description && (
        <div className="flex items-center justify-between group">
          <div className="flex items-center gap-2 flex-1">
            <Tag className="w-4 h-4 text-muted-foreground" />
            {editMode === 'description' ? (
              <input
                type="text"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="px-2 py-1 border rounded text-sm w-full focus:outline-none focus:ring-2 focus:ring-primary bg-muted/10 border-border"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveEdit('description');
                  if (e.key === 'Escape') handleCancelEdit();
                }}
              />
            ) : (
              <span className="text-sm text-muted-foreground">
                {parsedData.description}
              </span>
            )}
          </div>
          {editMode === 'description' ? (
            <div className="flex gap-1">
              <Button
                onClick={() => handleSaveEdit('description')}
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-success hover:text-success"
              >
                <CheckCircle className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleCancelEdit}
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Button
              onClick={() => handleStartEdit('description', parsedData.description)}
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground"
            >
              <Edit2 className="w-3 h-3" />
            </Button>
          )}
        </div>
      )}

      {/* Date */}
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">
          {formatDate(parsedData.date)}
        </span>
      </div>

      {/* Hashtags/Tags */}
      {parsedData.hashtags && parsedData.hashtags.length > 0 && (
        <div className="flex items-start gap-2">
          <Hash className="w-4 h-4 text-muted-foreground mt-0.5" />
          <div className="flex flex-wrap gap-1">
            {parsedData.hashtags.map((tag, index) => (
              <span
                key={index}
                className="px-2 py-0.5 text-xs font-medium rounded-full bg-primary/10 text-primary"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Mentions/Participants */}
      {parsedData.mentions && parsedData.mentions.length > 0 && (
        <div className="flex items-start gap-2">
          <Users className="w-4 h-4 text-muted-foreground mt-0.5" />
          <div className="flex flex-wrap gap-1">
            {parsedData.mentions.map((mention, index) => (
              <span
                key={index}
                className="px-2 py-0.5 text-xs font-medium rounded-full bg-accent/10 text-accent"
              >
                @{mention}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Linked Entities Info */}
      {parsedData.linkedEntities && parsedData.linkedEntities.length > 0 && (
        <div className="pt-2 border-t border-border">
          <p className="text-xs text-muted-foreground mb-1">Detected:</p>
          <div className="space-y-1">
            {parsedData.linkedEntities.map((entity, index) => (
              <div
                key={index}
                className="text-xs text-muted-foreground flex items-center gap-2"
              >
                <span className="capitalize">{entity.type}:</span>
                <span className="font-medium">{entity.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <Button
          onClick={() => onConfirm(parsedData)}
          variant="default"
          size="sm"
          className="flex-1 flex items-center justify-center gap-2"
        >
          <CheckCircle className="w-4 h-4" />
          Confirm & Add
        </Button>
        <Button
          onClick={onCancel}
          variant="outline"
          size="sm"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
