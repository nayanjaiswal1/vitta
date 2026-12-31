import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { chatApi } from '@services/api';
import { AlertCircle, Send, User, CheckCircle } from 'lucide-react';
import { Button, Input } from '@/design-system';

const TOOLS = [
  {
    to: '/transactions/ai-sync?mode=edit',
    title: 'Fix categories in bulk',
    description: 'Describe the change, then tick what to keep',
  },
  {
    to: '/transactions/ai-sync',
    title: 'Read a receipt or statement',
    description: 'Upload a file and review what it adds',
  },
  {
    to: '/transactions/duplicates',
    title: 'Find duplicates',
    description: 'Compare matching transactions and merge them',
  },
];

export default function AIPage() {
  const [message, setMessage] = useState('');
  // The server creates the conversation on the first message and returns its id.
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<any[]>([
    {
      role: 'assistant',
      content:
        'I can work on your transactions by chat:\n\n• Add a transaction (e.g., "I spent 500 on groceries")\n• Answer questions about your balance, spending and budgets',
      timestamp: new Date(),
    },
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: suggestions } = useQuery({
    queryKey: ['chat-suggestions'],
    queryFn: chatApi.getSuggestions,
  });

  const sendMessageMutation = useMutation({
    mutationFn: (text: string) => chatApi.sendMessage({ message: text, conversationId }),
    onSuccess: (response) => {
      setConversationId(response.conversationId);
      const assistantMessage = {
        role: 'assistant',
        content: response.message,
        action: response.actionResult?.transaction ? response.action : undefined,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    },
  });

  const handleSend = () => {
    const text = message.trim();
    if (!text || sendMessageMutation.isPending) return;

    setMessages((prev) => [...prev, { role: 'user', content: text, timestamp: new Date() }]);
    setMessage('');
    sendMessageMutation.mutate(text);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex h-[calc(100vh-12rem)] flex-col space-y-6">
      {/* Chat Container */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-lg bg-card shadow">
        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[70%] rounded-lg px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground'
                }`}
              >
                <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                {msg.action && (
                  <div className="mt-3 rounded border-t border-border pt-3">
                    <div className="flex items-center gap-2 text-xs text-success">
                      <CheckCircle className="h-4 w-4" />
                      <span>Transaction added</span>
                    </div>
                  </div>
                )}
                <p className="mt-1 text-xs opacity-70">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </p>
              </div>
              {msg.role === 'user' && (
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-muted/80">
                  <User className="h-5 w-5 text-muted-foreground" />
                </div>
              )}
            </div>
          ))}
          {sendMessageMutation.isError && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">That message did not go through.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => sendMessageMutation.mutate(sendMessageMutation.variables)}
              >
                Send again
              </Button>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestions */}
        {messages.length === 1 && suggestions && (
          <div className="border-t p-4">
            <p className="mb-3 text-sm font-medium text-foreground">Quick suggestions:</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.slice(0, 4).map((suggestion) => (
                <Button
                  key={suggestion.command}
                  variant="secondary"
                  size="sm"
                  onClick={() => setMessage(suggestion.command)}
                >
                  {suggestion.text}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="border-t p-4">
          <div className="flex gap-3">
            <Input
              type="text"
              aria-label="Message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type a message... (e.g., 'I spent 500 on groceries today')"
              className="flex-1"
            />
            <Button
              variant="default"
              onClick={handleSend}
              disabled={!message.trim() || sendMessageMutation.isPending}
              className="px-6"
            >
              {sendMessageMutation.isPending ? (
                'Sending...'
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Send
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Other AI tools */}
      <nav aria-label="Other AI tools" className="grid gap-4 md:grid-cols-3">
        {TOOLS.map(({ to, title, description }) => (
          <Link
            key={to}
            to={to}
            className="rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/50 active:bg-muted"
          >
            <span className="block font-semibold text-foreground">{title}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{description}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
