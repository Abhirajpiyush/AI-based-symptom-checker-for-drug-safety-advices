import { Image, Code, Mic, Send } from 'lucide-react';
import { useState } from 'react';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !disabled) {
      onSend(input);
      setInput('');
    }
  };

  return (
    <div className="border-t border-gray-200 bg-white px-6 py-4">
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
        <div className="relative flex items-end gap-2 bg-white border border-gray-300 rounded-lg px-3 py-2 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
          <div className="flex gap-1 pb-2">
            <button
              type="button"
              className="p-1.5 hover:bg-gray-100 rounded transition-colors"
            >
              <Image className="w-5 h-5 text-gray-600" />
            </button>
            <button
              type="button"
              className="p-1.5 hover:bg-gray-100 rounded transition-colors"
            >
              <Code className="w-5 h-5 text-gray-600" />
            </button>
            <button
              type="button"
              className="p-1.5 hover:bg-gray-100 rounded transition-colors"
            >
              <Mic className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Describe your symptoms..."
            disabled={disabled}
            rows={1}
            className="flex-1 resize-none bg-transparent border-none focus:outline-none text-gray-900 placeholder-gray-500 py-2"
            style={{ minHeight: '40px', maxHeight: '200px' }}
          />

          <button
            type="submit"
            disabled={!input.trim() || disabled}
            className="flex-shrink-0 p-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed rounded-full transition-colors mb-1"
          >
            <Send className="w-4 h-4 text-gray-700" />
          </button>
        </div>
      </form>
    </div>
  );
}
