import { Bot, Minimize2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ChatHeaderProps {
  isMinimized: boolean;
  onMinimize: () => void;
  onClose: () => void;
}

export default function ChatHeader({ isMinimized, onMinimize, onClose }: ChatHeaderProps) {
  return (
    <div className="flex items-center justify-between rounded-t-lg bg-primary px-4 py-3 text-white">
      <div className="flex items-center gap-2">
        <Bot className="h-5 w-5" />
        <span className="font-semibold">AI Assistant</span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          onClick={onMinimize}
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          aria-label={isMinimized ? 'Expand' : 'Minimize'}
        >
          <Minimize2 className="h-4 w-4" />
        </Button>
        <Button
          onClick={onClose}
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
