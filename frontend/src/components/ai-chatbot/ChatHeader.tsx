import { Bot, Minimize2, X } from 'lucide-react';

interface ChatHeaderProps {
    isMinimized: boolean;
    onMinimize: () => void;
    onClose: () => void;
}

export default function ChatHeader({ isMinimized, onMinimize, onClose }: ChatHeaderProps) {
    return (
        <div className="flex items-center justify-between rounded-t-lg bg-blue-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
                <Bot className="h-5 w-5" />
                <span className="font-semibold">AI Assistant</span>
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={onMinimize}
                    className="rounded p-1 hover:bg-blue-700"
                    aria-label={isMinimized ? 'Expand' : 'Minimize'}
                >
                    <Minimize2 className="h-4 w-4" />
                </button>
                <button
                    onClick={onClose}
                    className="rounded p-1 hover:bg-blue-700"
                    aria-label="Close"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
