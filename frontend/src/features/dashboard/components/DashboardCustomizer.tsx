import { useState, useEffect } from 'react';
import { Settings, Plus, RotateCcw, Save, X, GripVertical, Eye } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useWidgetPreferences } from '../hooks/useWidgetPreferences';
import { WidgetGallery } from './WidgetGallery';
import { Button } from '@/components/ui/button';

interface Props {
  isCustomizing: boolean;
  onToggleCustomizing: () => void;
}

export function DashboardCustomizer({ isCustomizing, onToggleCustomizing }: Props) {
  const { resetToDefault, isResetting } = useWidgetPreferences();
  const [showGallery, setShowGallery] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showHelpTooltip, setShowHelpTooltip] = useState(true);

  // Reshow the tip each time customization mode is (re-)entered, rather than only once ever.
  useEffect(() => {
    if (isCustomizing) setShowHelpTooltip(true);
  }, [isCustomizing]);

  const handleReset = () => {
    resetToDefault();
    setShowResetConfirm(false);
    onToggleCustomizing();
  };

  const handleDone = () => {
    onToggleCustomizing();
    toast.success('Dashboard customization saved');
  };

  return (
    <>
      {/* Customization Toolbar */}
      {isCustomizing ? (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-40 bg-card rounded-lg shadow-2xl border border-border">
          <div className="flex items-center gap-2 px-4 py-3">
            <div className="flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary rounded-lg">
              <Settings className="h-4 w-4" />
              <span className="text-sm font-medium">Customizing Dashboard</span>
            </div>

            <div className="h-6 w-px bg-muted/10" />

            <Button
              variant="default"
              size="sm"
              onClick={() => setShowGallery(true)}
              className="flex items-center gap-2 px-4 py-2"
            >
              <Plus className="h-4 w-4" />
              Add Widget
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowResetConfirm(true)}
              className="flex items-center gap-2 px-4 py-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset to Default
            </Button>

            <div className="h-6 w-px bg-muted/10" />

            <button
              onClick={handleDone}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-success-foreground bg-success rounded-lg hover:bg-success/90 transition-colors"
            >
              <Save className="h-4 w-4" />
              Done
            </button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={onToggleCustomizing}
          className="flex items-center gap-2 px-4 py-2"
        >
          <Settings className="h-4 w-4" />
          Customize Dashboard
        </Button>
      )}

      {/* Widget Gallery */}
      <WidgetGallery isOpen={showGallery} onClose={() => setShowGallery(false)} />

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-black bg-opacity-50"
              onClick={() => setShowResetConfirm(false)}
            />

            <div className="relative bg-card rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-warning/10 rounded-full flex items-center justify-center">
                  <RotateCcw className="h-6 w-6 text-warning" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Reset Dashboard Layout?
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    This will reset your dashboard to the default layout and remove all
                    customizations. This action cannot be undone.
                  </p>
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowResetConfirm(false)}
                      className="flex-1 px-4 py-2"
                      disabled={isResetting}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleReset}
                      disabled={isResetting}
                      className="flex-1 px-4 py-2"
                    >
                      {isResetting ? 'Resetting...' : 'Reset'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Help Tooltip */}
      {isCustomizing && showHelpTooltip && (
        <div className="fixed top-20 right-6 z-40 bg-primary/10 border border-primary/20 rounded-lg p-4 max-w-sm shadow-card-hover animate-fade-in-left">
          <div className="flex items-start justify-between mb-2">
            <h4 className="font-semibold text-primary">Customization Mode</h4>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowHelpTooltip(false)}
              aria-label="Close help"
              className="text-primary hover:text-primary"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <ul className="text-sm text-primary space-y-2">
            <li className="flex items-start gap-2">
              <GripVertical className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>Drag the handle to reorder widgets</span>
            </li>
            <li className="flex items-start gap-2">
              <Eye className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>Toggle visibility of widgets</span>
            </li>
            <li className="flex items-start gap-2">
              <Settings className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>Configure widget settings</span>
            </li>
            <li className="flex items-start gap-2">
              <X className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>Remove widgets from dashboard</span>
            </li>
            <li className="flex items-start gap-2">
              <Plus className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>Add new widgets from gallery</span>
            </li>
          </ul>
          <div className="mt-4 pt-3 border-t border-primary/20">
            <p className="text-xs text-primary">
              Changes are saved automatically. Click <strong>Done</strong> when finished.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
