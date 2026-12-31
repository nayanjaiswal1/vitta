import { ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X, Settings, Eye, EyeOff } from 'lucide-react';
import { WidgetConfig } from '../api/dashboard-preferences.api';
import { getWidgetDefinition } from '../config/widgetRegistry';
import { Button } from '@/design-system';

interface Props {
  widget: WidgetConfig;
  children: ReactNode;
  isCustomizing?: boolean;
  onRemove?: () => void;
  onConfigure?: () => void;
  onToggleVisibility?: () => void;
}

export function WidgetWrapper({
  widget,
  children,
  isCustomizing = false,
  onRemove,
  onConfigure,
  onToggleVisibility,
}: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: widget.id,
    disabled: !isCustomizing,
  });

  const definition = getWidgetDefinition(widget.type);
  const name = definition?.name ?? 'widget';

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1,
    zIndex: isDragging ? 50 : 'auto',
  };

  return (
    <div ref={setNodeRef} style={style} className="h-full">
      <div
        className={`flex h-full flex-col rounded-card ${
          definition?.bare && !isCustomizing
            ? ''
            : 'overflow-hidden border border-border bg-card shadow-card [&_.card-base]:border-0 [&_.card-base]:shadow-none'
        }`}
      >
        {/* A row of its own, so the controls never cover the numbers. */}
        {isCustomizing && (
          <div className="flex items-center gap-1 border-b border-border bg-muted px-2 py-1">
            <Button
              variant="ghost"
              size="icon"
              {...attributes}
              {...listeners}
              className="cursor-move touch-none"
              aria-label={`Move ${name}`}
              title="Drag to reorder"
            >
              <GripVertical className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Button>
            <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
              {widget.visible ? '' : 'Hidden'}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleVisibility}
              aria-label={`${widget.visible ? 'Hide' : 'Show'} ${name}`}
              title={widget.visible ? 'Hide widget' : 'Show widget'}
            >
              {widget.visible ? (
                <Eye className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onConfigure}
              aria-label={`Configure ${name}`}
              title="Configure widget"
            >
              <Settings className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onRemove}
              className="hover:bg-destructive/10"
              aria-label={`Remove ${name}`}
              title="Remove widget"
            >
              <X className="h-4 w-4 text-destructive" aria-hidden="true" />
            </Button>
          </div>
        )}

        {/* Widget Content */}
        <div
          style={{ maxHeight: widget.config?.maxHeight }}
          className={`min-h-0 flex-1 ${widget.config?.maxHeight ? 'overflow-y-auto' : ''} ${!widget.visible && isCustomizing ? 'opacity-40 grayscale' : ''}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
