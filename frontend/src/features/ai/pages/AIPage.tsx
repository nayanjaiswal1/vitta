import { useState, useRef, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { chatApi } from '@services/api';
import { Send, Bot, User, Sparkles, FileText, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AIPage() {
  const [message, setMessage] = useState('');
  const [conversationId] = useState(() => `conv-${Date.now()}`);
  const [messages, setMessages] = useState<any[]>([
    {
      role: 'assistant',
      content:
        'Hi! I\'m your AI financial assistant. I can help you:\n\n• Create transactions naturally (e.g., "I spent $50 on groceries")\n• Categorize your transactions automatically\n• Parse receipts and extract transaction details\n• Answer questions about your finances\n\nWhat would you like to do?',
      timestamp: new Date(),
    },
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: suggestions } = useQuery({
    queryKey: ['chat-suggestions'],
    queryFn: chatApi.getSuggestions,
  });

  const sendMessageMutation = useMutation({
    mutationFn: (data: any) => chatApi.sendMessage(data),
    onSuccess: (response) => {
      const assistantMessage = {
        role: 'assistant',
        content: response.data.message,
        action: response.data.action,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    },
  });

  const handleSend = async () => {
    if (!message.trim()) return;

    const userMessage = {
      role: 'user',
      content: message,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setMessage('');

    await sendMessageMutation.mutateAsync({
      message,
      conversationId,
    });
  };

  const handleSuggestion = (suggestion: string) => {
    setMessage(suggestion);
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
              {msg.role === 'assistant' && (
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Bot className="h-5 w-5 text-primary" />
                </div>
              )}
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
                      <span>Action completed: {msg.action.action}</span>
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
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestions */}
        {messages.length === 1 && suggestions && (
          <div className="border-t p-4">
            <p className="mb-3 text-sm font-medium text-foreground">Quick suggestions:</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.slice(0, 4).map((suggestion: any, index: number) => (
                <Button
                  key={index}
                  variant="secondary"
                  size="sm"
                  onClick={() => handleSuggestion(suggestion.data?.text || suggestion.type)}
                  className="rounded-full"
                >
                  {suggestion.data?.text || suggestion.type}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="border-t p-4">
          <div className="flex gap-3">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type a message... (e.g., 'I spent $50 on groceries today')"
              className="flex-1 rounded-lg border border-border px-4 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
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

      {/* AI Tools Grid */}
      <div className="grid gap-4 md:grid-cols-3">
        <AIToolCard
          icon={Sparkles}
          title="Auto-Categorize"
          description="Automatically categorize uncategorized transactions"
          color="bg-brand/10 text-brand"
        />
        <AIToolCard
          icon={FileText}
          title="Parse Receipt"
          description="Extract transaction details from receipts"
          color="bg-success/10 text-success"
        />
        <AIToolCard
          icon={CheckCircle}
          title="Detect Duplicates"
          description="Find and merge duplicate transactions"
          color="bg-primary/10 text-primary"
        />
      </div>
    </div>
  );
}

function AIToolCard({
  icon: Icon,
  title,
  description,
  color,
}: {
  icon: any;
  title: string;
  description: string;
  color: string;
}) {
  return (
    <div className="cursor-pointer rounded-lg bg-card p-4 shadow transition-shadow hover:shadow-card-hover">
      <div className={`inline-flex rounded-lg p-3 ${color}`}>
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-3 font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
