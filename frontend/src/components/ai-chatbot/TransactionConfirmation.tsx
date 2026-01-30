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
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-green-500" />
          Confirm Transaction
        </h3>
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Amount */}
      <div className="flex items-center justify-between group">
        <div className="flex items-center gap-2 flex-1">
          <DollarSign className="w-4 h-4 text-gray-400" />
          {editMode === 'amount' ? (
            <input
              type="number"
              value={editValue}
              onChange={(e) => setEditValue(parseFloat(e.target.value))}
              className="px-2 py-1 border rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveEdit('amount');
                if (e.key === 'Escape') handleCancelEdit();
              }}
            />
          ) : (
            <span className="font-semibold text-lg text-gray-900 dark:text-white">
              {parsedData.currency || '₹'}
              {parsedData.amount?.toFixed(2) || '0.00'}
            </span>
          )}
        </div>
        {editMode === 'amount' ? (
          <div className="flex gap-1">
            <button
              onClick={() => handleSaveEdit('amount')}
              className="text-green-600 hover:text-green-700"
            >
              <CheckCircle className="w-4 h-4" />
            </button>
            <button onClick={handleCancelEdit} className="text-red-600 hover:text-red-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => handleStartEdit('amount', parsedData.amount)}
            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600"
          >
            <Edit2 className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Description */}
      {parsedData.description && (
        <div className="flex items-center justify-between group">
          <div className="flex items-center gap-2 flex-1">
            <Tag className="w-4 h-4 text-gray-400" />
            {editMode === 'description' ? (
              <input
                type="text"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="px-2 py-1 border rounded text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveEdit('description');
                  if (e.key === 'Escape') handleCancelEdit();
                }}
              />
            ) : (
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {parsedData.description}
              </span>
            )}
          </div>
          {editMode === 'description' ? (
            <div className="flex gap-1">
              <button
                onClick={() => handleSaveEdit('description')}
                className="text-green-600 hover:text-green-700"
              >
                <CheckCircle className="w-4 h-4" />
              </button>
              <button onClick={handleCancelEdit} className="text-red-600 hover:text-red-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => handleStartEdit('description', parsedData.description)}
              className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600"
            >
              <Edit2 className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Date */}
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-gray-400" />
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {formatDate(parsedData.date)}
        </span>
      </div>

      {/* Hashtags/Tags */}
      {parsedData.hashtags && parsedData.hashtags.length > 0 && (
        <div className="flex items-start gap-2">
          <Hash className="w-4 h-4 text-gray-400 mt-0.5" />
          <div className="flex flex-wrap gap-1">
            {parsedData.hashtags.map((tag, index) => (
              <span
                key={index}
                className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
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
          <Users className="w-4 h-4 text-gray-400 mt-0.5" />
          <div className="flex flex-wrap gap-1">
            {parsedData.mentions.map((mention, index) => (
              <span
                key={index}
                className="px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"
              >
                @{mention}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Linked Entities Info */}
      {parsedData.linkedEntities && parsedData.linkedEntities.length > 0 && (
        <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Detected:</p>
          <div className="space-y-1">
            {parsedData.linkedEntities.map((entity, index) => (
              <div
                key={index}
                className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-2"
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
          className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <CheckCircle className="w-4 h-4" />
          Confirm & Add
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
