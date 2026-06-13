import { Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ChatFloatingButtonProps {
  onClick: () => void;
}

export default function ChatFloatingButton({ onClick }: ChatFloatingButtonProps) {
  return (
    <Button
      onClick={onClick}
      variant="default"
      size="icon"
      className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg transition-transform hover:scale-110"
      aria-label="Open AI Assistant"
    >
      <Bot className="h-6 w-6" />
    </Button>
  );
}
