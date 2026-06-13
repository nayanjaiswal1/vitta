import { Button } from '@/components/ui/button';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  onSave: () => void;
  saveLoading?: boolean;
}

export const Dialog = ({ isOpen, onClose, title, children, onSave, saveLoading }: DialogProps) =>
  isOpen ? (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-lg shadow-xl max-w-md w-full p-5">
        <h2 className="text-lg font-semibold text-foreground mb-3">{title}</h2>
        {children}
        <div className="flex gap-2 mt-5">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={saveLoading}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            variant="default"
            onClick={onSave}
            disabled={saveLoading}
            className="flex-1 bg-primary/10 hover:bg-primary"
          >
            {saveLoading ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>
    </div>
  ) : null;
