import { useState } from 'react';
import { X, Search, Plus, Check } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getAllWidgets, WidgetCategory, WidgetDefinition } from '../config/widgetRegistry';
import { useWidgetPreferences } from '../hooks/useWidgetPreferences';
import { WidgetConfig } from '../api/dashboard-preferences.api';
import { Button } from '@/components/ui/button';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const categoryLabels: Record<WidgetCategory, string> = {
  'salary-flow': 'Salary Flow',
  financial: 'Financial',
  budgets: 'Budgets',
  analytics: 'Analytics',
  goals: 'Goals',
  investments: 'Investments',
};

export function WidgetGallery({ isOpen, onClose }: Props) {
  const { widgets, addWidget } = useWidgetPreferences();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<WidgetCategory | 'all'>('all');

  const allWidgets = getAllWidgets();

  const filteredWidgets = allWidgets.filter((widget) => {
    const matchesSearch =
      widget.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      widget.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || widget.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const isWidgetAdded = (widgetType: string) => {
    return widgets.some((w) => w.type === widgetType);
  };

  const handleAddWidget = (definition: WidgetDefinition) => {
    const newWidget: WidgetConfig = {
      id: `${definition.type}-${Date.now()}`,
      type: definition.type,
      position: widgets.length,
      size: definition.defaultSize,
      visible: true,
      config: {},
    };
    addWidget(newWidget);
    toast.success(`${definition.name} added to dashboard`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />

        {/* Modal */}
        <div className="relative bg-card rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="sticky top-0 bg-card border-b border-border px-6 py-4 z-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-foreground">Widget Gallery</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="p-2 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </Button>
            </div>

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search widgets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            {/* Category Filters */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              <Button
                onClick={() => setSelectedCategory('all')}
                variant={selectedCategory === 'all' ? 'default' : 'ghost'}
                size="sm"
                className="whitespace-nowrap"
              >
                All Widgets
              </Button>
              {Object.entries(categoryLabels).map(([key, label]) => (
                <Button
                  key={key}
                  onClick={() => setSelectedCategory(key as WidgetCategory)}
                  variant={selectedCategory === key ? 'default' : 'ghost'}
                  size="sm"
                  className="whitespace-nowrap"
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {/* Widget Grid */}
          <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 220px)' }}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredWidgets.map((widget) => {
                const added = isWidgetAdded(widget.type);
                return (
                  <div
                    key={widget.id}
                    className={`border rounded-lg p-4 hover:shadow-card-hover transition-all ${
                      added ? 'border-success/30 bg-success/10' : 'border-border'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">{widget.name}</h3>
                        <p className="text-sm text-muted-foreground mb-2">{widget.description}</p>
                        <span className="inline-block px-2 py-1 text-xs font-medium text-primary bg-primary/10 rounded">
                          {categoryLabels[widget.category]}
                        </span>
                      </div>
                    </div>

                    <Button
                      onClick={() => !added && handleAddWidget(widget)}
                      disabled={added}
                      className={`w-full mt-3 ${added ? 'bg-success/10 text-success hover:bg-success/10 cursor-not-allowed' : ''}`}
                    >
                      {added ? (
                        <>
                          <Check className="h-4 w-4" />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          Add Widget
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>

            {filteredWidgets.length === 0 && (
              <div className="text-center py-12">
                <Search className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No widgets found matching your search</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
