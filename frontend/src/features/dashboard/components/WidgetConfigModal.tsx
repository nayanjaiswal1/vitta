import { useState } from 'react';
import { Save } from 'lucide-react';
import { WidgetConfig } from '../api/dashboard-preferences.api';
import { getWidgetDefinition, WidgetSize } from '../config/widgetRegistry';
import { useWidgetPreferences } from '../hooks/useWidgetPreferences';
import { Button } from '@/design-system';
import Modal from '@/components/ui/Modal';
import { FormInput } from '@/components/ui/form-input';

// 'small' renders like 'medium' (one column), so it isn't offered.
const WIDTHS: Array<{ size: WidgetSize; label: string }> = [
  { size: 'medium', label: '1/3 width' },
  { size: 'large', label: '2/3 width' },
  { size: 'full-width', label: 'Full width' },
];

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
  const [maxHeight, setMaxHeight] = useState(widget?.config?.maxHeight?.toString() ?? '');

  if (!isOpen || !widget) return null;

  const definition = getWidgetDefinition(widget.type);
  if (!definition) return null;

  const handleSave = () => {
    updateWidget(widget.id, {
      size: size as WidgetSize,
      config: {
        ...config,
        title: title || undefined,
        maxHeight: Number(maxHeight) > 0 ? Number(maxHeight) : undefined,
      },
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configure Widget"
      footer={
        <>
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
        </>
      }
    >
      {/* Content */}
      <div className="pt-4 space-y-4">
        {/* Widget Name */}
        <div>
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
          <p id="widget-width" className="block text-sm font-medium text-foreground mb-2">
            Width
          </p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="widget-width">
            {WIDTHS.map((w) => {
              const selected = size === w.size || (size === 'small' && w.size === 'medium');
              return (
                <Button
                  key={w.size}
                  type="button"
                  onClick={() => setSize(w.size)}
                  variant={selected ? 'default' : 'outline'}
                  aria-pressed={selected}
                  size="sm"
                >
                  {w.label}
                </Button>
              );
            })}
          </div>
        </div>

        <FormInput
          id="max-height"
          label="Max height in px (empty = fit content)"
          type="number"
          min={100}
          step={20}
          value={maxHeight}
          onChange={(e) => setMaxHeight(e.target.value)}
          placeholder="Auto"
        />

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
      </div>
    </Modal>
  );
}
