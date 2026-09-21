import { Bot, Minimize2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HStack } from '@/components/ui/Stack';

interface ChatHeaderProps {
  isMinimized: boolean;
  onMinimize: () => void;
  onClose: () => void;
}

export default function ChatHeader({ isMinimized, onMinimize, onClose }: ChatHeaderProps) {
  return (
    <HStack
      justify="between"
      align="center"
      className="rounded-t-lg bg-primary px-4 py-3 text-primary-foreground"
    >
      <HStack gap="sm" align="center">
        <Bot className="h-5 w-5" />
        <span className="font-semibold">AI Assistant</span>
      </HStack>
      <HStack gap="sm" align="center">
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
      </HStack>
    </HStack>
  );
}
