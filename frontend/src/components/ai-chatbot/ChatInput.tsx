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
          <div className="flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-200 px-3 py-2">
            <Paperclip className="h-4 w-4 text-blue-600 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-blue-900 truncate">{selectedFile.name}</p>
              <p className="text-xs text-blue-600">{(selectedFile.size / 1024).toFixed(1)} KB</p>
            </div>
            <button
              onClick={handleRemoveFile}
              className="flex-shrink-0 rounded p-1 hover:bg-blue-100"
              aria-label="Remove file"
            >
              <X className="h-4 w-4 text-blue-600" />
            </button>
          </div>

          {/* Processor Selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-gray-700 whitespace-nowrap">Account:</label>
            <select
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="flex-1 text-xs px-2 py-1.5 border border-gray-300 rounded-md bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
            <label className="text-xs font-medium text-gray-700 whitespace-nowrap">
              Processor:
            </label>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="flex-1 text-xs px-2 py-1.5 border border-gray-300 rounded-md bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="ocr_space">📄 Free OCR (Basic)</option>
              <option value="gemini">✨ Google Gemini (Fast)</option>
              <option value="openai">🤖 OpenAI GPT-4 (Best)</option>
            </select>
          </div>

          {/* Upload Instruction */}
          <p className="text-xs text-center text-gray-600 italic">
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
          className="flex items-center justify-center rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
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
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          onClick={handleSend}
          disabled={(!message.trim() && !selectedFile) || isPending || processingStage !== 'idle'}
          className="flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label={selectedFile ? 'Upload file' : 'Send message'}
          title={selectedFile ? 'Upload file' : 'Send message'}
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
