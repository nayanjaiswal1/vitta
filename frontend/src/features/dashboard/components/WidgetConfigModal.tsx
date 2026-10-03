import { useState } from 'react';
import { X, Save } from 'lucide-react';
import { WidgetConfig } from '../api/dashboard-preferences.api';
import { getWidgetDefinition, WidgetSize } from '../config/widgetRegistry';
import { useWidgetPreferences } from '../hooks/useWidgetPreferences';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';

interface Props {
  widget: WidgetConfig | null;
  isOpen: boolean;
  onClose: () => void;
}

export function WidgetConfigModal({ widget, isOpen, onClose }: Props) {
  const { updateWidget } = useWidgetPreferences();
  const [config, setConfig] = useState(widget?.config || {});
  const [size, setSize] = useState(widget?.size || 'medium');
  const [title, setTitle] = useState(widget?.config?.title || '');

  if (!isOpen || !widget) return null;

  const definition = getWidgetDefinition(widget.type);
  if (!definition) return null;

  const handleSave = () => {
    updateWidget(widget.id, {
      size: size as WidgetSize,
      config: {
        ...config,
        title: title || undefined,
      },
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />

        {/* Modal */}
        <div className="relative bg-card rounded-lg shadow-xl max-w-md w-full">
          {/* Header */}
          <div className="border-b border-border px-5 pt-4 pb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Configure Widget</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="p-2 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="px-5 pt-4 pb-4 space-y-4">
            {/* Widget Name */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Widget Type</label>
              <p className="text-foreground font-semibold">{definition.name}</p>
              <p className="text-sm text-muted-foreground">{definition.description}</p>
            </div>

            {/* Custom Title */}
            <FormInput
              id="custom-title"
              label="Custom Title (Optional)"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={definition.name}
            />

            {/* Size Selection */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Widget Size</label>
              <div className="grid grid-cols-2 gap-2">
                {definition.allowedSizes.map((sizeOption) => (
                  <Button
                    key={sizeOption}
                    type="button"
                    onClick={() => setSize(sizeOption)}
                    variant={size === sizeOption ? 'secondary' : 'outline'}
                    size="sm"
                  >
                    {sizeOption === 'small' && 'Small'}
                    {sizeOption === 'medium' && 'Medium'}
                    {sizeOption === 'large' && 'Large'}
                    {sizeOption === 'full-width' && 'Full Width'}
                  </Button>
                ))}
              </div>
            </div>

            {/* Parts to show (widgets made of several sections) */}
            {definition.sections && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Show</label>
                <div className="grid grid-cols-2 gap-2">
                  {definition.sections.map((section) => {
                    const shown = config.sections ?? definition.sections!.map((s) => s.id);
                    return (
                      <label key={section.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={shown.includes(section.id)}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              sections: e.target.checked
                                ? [...shown, section.id]
                                : shown.filter((id) => id !== section.id),
                            })
                          }
                        />
                        {section.label}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Date Range (if applicable) */}
            {widget.type.includes('trend') ||
              (widget.type.includes('flow') && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Date Range
                  </label>
                  <select
                    value={config.dateRange || '30days'}
                    onChange={(e) => setConfig({ ...config, dateRange: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <option value="7days">Last 7 Days</option>
                    <option value="30days">Last 30 Days</option>
                    <option value="3months">Last 3 Months</option>
                    <option value="6months">Last 6 Months</option>
                    <option value="1year">Last Year</option>
                  </select>
                </div>
              ))}

            {/* Refresh Interval */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Auto-Refresh Interval
              </label>
              <select
                value={config.refreshInterval || 0}
                onChange={(e) => setConfig({ ...config, refreshInterval: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value={0}>Manual Only</option>
                <option value={30}>30 seconds</option>
                <option value={60}>1 minute</option>
                <option value={300}>5 minutes</option>
                <option value={600}>10 minutes</option>
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-border px-5 py-4 flex justify-end gap-3">
            <Button variant="outline" size="sm" onClick={onClose} className="px-4 py-2">
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSave}
              className="px-4 py-2 flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
