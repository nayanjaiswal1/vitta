import { Button } from '@/components/ui/button';
import { ActionButtonProps } from '@/types/admin.types';

export const ActionButton = ({ onClick, icon: Icon, color, title }: ActionButtonProps) => (
  <Button
    variant="ghost"
    size="icon"
    onClick={onClick}
    className={`p-1.5 hover:bg-${color}-50 text-${color}-600`}
    title={title}
  >
    <Icon className="w-3.5 h-3.5" />
  </Button>
);
