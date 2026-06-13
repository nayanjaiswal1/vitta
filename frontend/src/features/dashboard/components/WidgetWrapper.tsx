import { ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X, Settings, Eye, EyeOff } from 'lucide-react';
import { WidgetConfig } from '../api/dashboard-preferences.api';
import { getSizeClass } from '../config/widgetRegistry';
import { Button } from '@/components/ui/button';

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

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1,
    zIndex: isDragging ? 50 : 'auto',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${getSizeClass(widget.size)} h-full transition-all duration-200`}
    >
      <div
        className={`relative h-full rounded-2xl bg-card border border-border/50 shadow-card overflow-hidden transition-all duration-200 ${
          isCustomizing
            ? 'ring-2 ring-primary ring-offset-2 ring-offset-background'
            : 'hover:shadow-card'
        }`}
      >
        {/* Customization Overlay */}
        {isCustomizing && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] z-10 pointer-events-none" />
        )}

        {/* Control Bar */}
        {isCustomizing && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 bg-background/90 backdrop-blur-md rounded-lg shadow-card-hover border border-border/50 p-1.5 pointer-events-auto animate-in fade-in zoom-in duration-200">
            {/* Drag Handle */}
            <button
              {...attributes}
              {...listeners}
              className="p-1.5 hover:bg-accent hover:text-accent-foreground rounded-md cursor-move transition-colors"
              title="Drag to reorder"
            >
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </button>

            {/* Visibility Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleVisibility}
              className="p-1.5 hover:bg-accent hover:text-accent-foreground rounded-md transition-colors"
              title={widget.visible ? 'Hide widget' : 'Show widget'}
            >
              {widget.visible ? (
                <Eye className="h-4 w-4 text-muted-foreground" />
              ) : (
                <EyeOff className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>

            {/* Configure */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onConfigure}
              className="p-1.5 hover:bg-accent hover:text-accent-foreground rounded-md transition-colors"
              title="Configure widget"
            >
              <Settings className="h-4 w-4 text-muted-foreground" />
            </Button>

            {/* Remove */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onRemove}
              className="p-1.5 hover:bg-destructive/10 hover:text-destructive rounded-md transition-colors"
              title="Remove widget"
            >
              <X className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        )}

        {/* Widget Content */}
        <div className={`h-full ${!widget.visible && isCustomizing ? 'opacity-40 grayscale' : ''}`}>
          {children}
        </div>
      </div>
    </div>
  );
}
