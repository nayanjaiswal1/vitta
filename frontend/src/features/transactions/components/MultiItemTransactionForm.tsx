import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/design-system';
import { Input } from '@/design-system';
import { useCurrency } from '@/hooks/useCurrency';

interface LineItem {
  categoryId: string;
  description: string;
  amount: number;
}

interface MultiItemTransactionFormProps {
  categories: any[];
  value: LineItem[];
  onChange: (items: LineItem[]) => void;
}

export function MultiItemTransactionForm({
  categories,
  value,
  onChange,
}: MultiItemTransactionFormProps) {
  const { symbol } = useCurrency();
  const handleAddItem = () => {
    onChange([...value, { categoryId: '', description: '', amount: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    const newItems = value.filter((_, i) => i !== index);
    onChange(newItems);
  };

  const handleUpdateItem = (index: number, field: keyof LineItem, itemValue: any) => {
    const newItems = [...value];
    newItems[index] = { ...newItems[index], [field]: itemValue };
    onChange(newItems);
  };

  const totalAmount = value.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Transaction Items</Label>
        <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
          <Plus className="w-4 h-4 mr-2" />
          Add Item
        </Button>
      </div>

      <div className="space-y-3">
        {value.map((item, index) => (
          <div key={index} className="flex gap-2 items-start p-3 border rounded-lg bg-muted">
            <div className="flex-1 grid grid-cols-3 gap-2">
              {/* Category */}
              <div>
                <Label className="text-xs">Category</Label>
                <Select
                  value={item.categoryId}
                  onValueChange={(val) => handleUpdateItem(index, 'categoryId', val)}
                >
                  <SelectTrigger aria-label="Category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(categories) &&
                      categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Description */}
              <div>
                <Label className="text-xs">Description</Label>
                <Input
                  aria-label="Description"
                  placeholder="Item description"
                  value={item.description}
                  onChange={(e) => handleUpdateItem(index, 'description', e.target.value)}
                />
              </div>

              {/* Amount */}
              <div>
                <Label className="text-xs">Amount</Label>
                <Input
                  aria-label="Amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={item.amount || ''}
                  onChange={(e) =>
                    handleUpdateItem(index, 'amount', parseFloat(e.target.value) || 0)
                  }
                />
              </div>
            </div>

            {/* Remove Button */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleRemoveItem(index)}
              className="mt-5"
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      {value.length > 0 && (
        <div className="flex justify-end items-center gap-2 pt-2 border-t">
          <span className="text-sm font-medium text-muted-foreground">Total:</span>
          <span className="text-lg font-bold text-foreground">
            {symbol()}
            {totalAmount.toFixed(2)}
          </span>
        </div>
      )}

      {value.length === 0 && (
        <div className="text-center py-6 text-muted-foreground text-sm">
          No items added. Click "Add Item" to start.
        </div>
      )}
    </div>
  );
}
