import { Bot, User, CheckCircle, Loader2 } from 'lucide-react';
import ExtractedDataCard from './ExtractedDataCard';

export interface Message {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    action?: any;
    extractedData?: any;
    fileInfo?: any;
}

interface ChatMessagesProps {
    messages: Message[];
    messagesEndRef: React.RefObject<HTMLDivElement>;
    processingStage: string;
    getProcessingMessage: () => string;
    handleConfirmTransaction: (data: any) => void;
    handleCancelExtraction: () => void;
    isSubmitting: boolean;
    suggestions?: any;
    handleSuggestion: (suggestion: string) => void;
}

export default function ChatMessages({
    messages,
    messagesEndRef,
    processingStage,
    getProcessingMessage,
    handleConfirmTransaction,
    handleCancelExtraction,
    isSubmitting,
    suggestions,
    handleSuggestion,
}: ChatMessagesProps) {
    return (
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((msg, index) => (
                <div key={index}>
                    <div
                        className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        {msg.role === 'assistant' && (
                            <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                                <Bot className="h-4 w-4 text-blue-600" />
                            </div>
                        )}
                        <div
                            className={`max-w-[75%] rounded-lg px-3 py-2 ${msg.role === 'user'
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-100 text-gray-900'
                                }`}
                        >
                            <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                            {msg.action && (
                                <div className="mt-2 rounded border-t border-gray-200 pt-2">
                                    <div className="flex items-center gap-1 text-xs text-green-600">
                                        <CheckCircle className="h-3 w-3" />
                                        <span>Action: {msg.action.action}</span>
                                    </div>
                                </div>
                            )}
                            <p className="mt-1 text-xs opacity-70">
                                {new Date(msg.timestamp).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </p>
                        </div>
                        {msg.role === 'user' && (
                            <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gray-200">
                                <User className="h-4 w-4 text-gray-600" />
                            </div>
                        )}
                    </div>

                    {/* Extracted Data Card */}
                    {msg.extractedData && (
                        <div className="ml-9 mt-2">
                            <ExtractedDataCard
                                data={msg.extractedData}
                                onConfirm={handleConfirmTransaction}
                                onCancel={handleCancelExtraction}
                                isSubmitting={isSubmitting}
                            />
                        </div>
                    )}
                </div>
            ))}

            {/* Processing Indicator */}
            {processingStage !== 'idle' && processingStage !== 'done' && (
                <div className="flex items-start gap-2">
                    <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    </div>
                    <div className="rounded-lg bg-gray-100 px-3 py-2">
                        <p className="text-sm text-gray-900">{getProcessingMessage()}</p>
                    </div>
                </div>
            )}

            <div ref={messagesEndRef} />

            {/* Quick Suggestions */}
            {messages.length === 1 && suggestions?.data && Array.isArray(suggestions.data) && suggestions.data.length > 0 && (
                <div className="border-t px-4 py-3">
                    <p className="mb-2 text-xs font-medium text-gray-700">Quick suggestions:</p>
                    <div className="flex flex-wrap gap-2">
                        {suggestions.data.slice(0, 3).map((suggestion: any, index: number) => (
                            <button
                                key={index}
                                onClick={() => handleSuggestion(suggestion.command || suggestion)}
                                className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700 hover:bg-gray-200"
                            >
                                {suggestion.text || suggestion}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
