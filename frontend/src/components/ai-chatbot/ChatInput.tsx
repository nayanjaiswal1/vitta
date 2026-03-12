import { Send, Paperclip, X } from 'lucide-react';
import ChatInputWithAutocomplete from './ChatInputWithAutocomplete';

interface ChatInputProps {
  message: string;
  setMessage: (msg: string) => void;
  handleSend: () => void;
  isPending: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handlePaperclipClick: () => void;
  handleFileInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  selectedFile: File | null;
  handleRemoveFile: () => void;
  selectedProvider: string;
  setSelectedProvider: (provider: string) => void;
  processingStage: string;
  accounts: Array<{ id: string; name: string }>;
  selectedAccountId: string;
  setSelectedAccountId: (accountId: string) => void;
}

export default function ChatInput({
  message,
  setMessage,
  handleSend,
  isPending,
  fileInputRef,
  handlePaperclipClick,
  handleFileInputChange,
  selectedFile,
  handleRemoveFile,
  selectedProvider,
  setSelectedProvider,
  processingStage,
  accounts,
  selectedAccountId,
  setSelectedAccountId,
}: ChatInputProps) {
  return (
    <div className="border-t p-3">
      {/* File Preview */}
      {selectedFile && (
        <div className="mb-3 space-y-2">
          {/* File Info */}
          <div className="flex items-center gap-2 rounded-lg bg-primary/10 border border-primary/20 px-3 py-2">
            <Paperclip className="h-4 w-4 text-primary flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-primary truncate">{selectedFile.name}</p>
              <p className="text-xs text-primary">{(selectedFile.size / 1024).toFixed(1)} KB</p>
            </div>
            <button
              onClick={handleRemoveFile}
              className="flex-shrink-0 rounded p-1 hover:bg-primary/10"
              aria-label="Remove file"
            >
              <X className="h-4 w-4 text-primary" />
            </button>
          </div>

          {/* Processor Selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              Account:
            </label>
            <select
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="flex-1 text-xs px-2 py-1.5 border border-border rounded-md bg-white text-foreground focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              Processor:
            </label>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="flex-1 text-xs px-2 py-1.5 border border-border rounded-md bg-white text-foreground focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="ocr_space">📄 Free OCR (Basic)</option>
              <option value="gemini">✨ Google Gemini (Fast)</option>
              <option value="openai">🤖 OpenAI GPT-4 (Best)</option>
            </select>
          </div>

          {/* Upload Instruction */}
          <p className="text-xs text-center text-muted-foreground italic">
            Click Send to upload and process →
          </p>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="image/jpeg,image/jpg,image/png,application/pdf"
        onChange={handleFileInputChange}
        disabled={processingStage !== 'idle'}
      />

      <div className="flex gap-2">
        <button
          onClick={handlePaperclipClick}
          disabled={processingStage !== 'idle'}
          className="flex items-center justify-center rounded-lg border border-border bg-white px-3 py-2 text-muted-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Upload document"
          title="Upload invoice or receipt"
        >
          <Paperclip className="h-4 w-4" />
        </button>
        <ChatInputWithAutocomplete
          value={message}
          onChange={setMessage}
          onSubmit={handleSend}
          placeholder="Type @ or # for suggestions..."
          disabled={isPending}
          className="flex-1 rounded-lg border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <button
          onClick={handleSend}
          disabled={(!message.trim() && !selectedFile) || isPending || processingStage !== 'idle'}
          className="flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label={selectedFile ? 'Upload file' : 'Send message'}
          title={selectedFile ? 'Upload file' : 'Send message'}
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
