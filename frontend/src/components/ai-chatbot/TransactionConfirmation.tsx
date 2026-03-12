import { useState } from 'react';
import { CheckCircle, X, Edit2, DollarSign, Calendar, Tag, Hash, Users } from 'lucide-react';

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
        <button
          onClick={onCancel}
          className="text-muted-foreground hover:text-muted-foreground hover:text-muted"
        >
          <X className="w-4 h-4" />
        </button>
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
            <span className="font-semibold text-lg text-foreground text-white">
              {parsedData.currency || '₹'}
              {parsedData.amount?.toFixed(2) || '0.00'}
            </span>
          )}
        </div>
        {editMode === 'amount' ? (
          <div className="flex gap-1">
            <button
              onClick={() => handleSaveEdit('amount')}
              className="text-success hover:text-success"
            >
              <CheckCircle className="w-4 h-4" />
            </button>
            <button onClick={handleCancelEdit} className="text-error hover:text-danger">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => handleStartEdit('amount', parsedData.amount)}
            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-muted-foreground"
          >
            <Edit2 className="w-3 h-3" />
          </button>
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
              <span className="text-sm text-muted-foreground text-muted">
                {parsedData.description}
              </span>
            )}
          </div>
          {editMode === 'description' ? (
            <div className="flex gap-1">
              <button
                onClick={() => handleSaveEdit('description')}
                className="text-success hover:text-success"
              >
                <CheckCircle className="w-4 h-4" />
              </button>
              <button onClick={handleCancelEdit} className="text-error hover:text-danger">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => handleStartEdit('description', parsedData.description)}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-muted-foreground"
            >
              <Edit2 className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Date */}
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-muted text-muted-foreground">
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
                className="px-2 py-0.5 text-xs font-medium rounded-full bg-primary/10 bg-primary/10/30 text-primary text-primary"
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
        <div className="pt-2 border-t border-border border-border">
          <p className="text-xs text-muted text-muted-foreground mb-1">Detected:</p>
          <div className="space-y-1">
            {parsedData.linkedEntities.map((entity, index) => (
              <div
                key={index}
                className="text-xs text-muted text-muted-foreground flex items-center gap-2"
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
        <button
          onClick={() => onConfirm(parsedData)}
          className="flex-1 px-4 py-2 bg-primary/10 hover:bg-primary/10 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <CheckCircle className="w-4 h-4" />
          Confirm & Add
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 border border-border border-border hover:bg-muted/10 hover:bg-muted/10 text-muted-foreground text-muted text-sm font-medium rounded-lg transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
