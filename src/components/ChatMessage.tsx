import { User, Bot } from 'lucide-react';
import { DrugSafetyCard, DrugInfo } from './DrugSafetyCard';

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  drugResults?: DrugInfo[];
}

export function ChatMessage({ role, content, drugResults }: ChatMessageProps) {
  return (
    <div className={`flex gap-4 px-6 py-6 ${role === 'assistant' ? 'bg-gray-50' : 'bg-white'}`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
        role === 'user' ? 'bg-blue-600' : 'bg-gray-800'
      }`}>
        {role === 'user' ? (
          <User className="w-5 h-5 text-white" />
        ) : (
          <Bot className="w-5 h-5 text-white" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="prose prose-sm max-w-none">
          <p className="text-gray-900 whitespace-pre-wrap">{content}</p>
        </div>

        {drugResults && drugResults.length > 0 && (
          <div className="mt-4 space-y-3">
            {drugResults.map((drug, index) => (
              <DrugSafetyCard key={index} drug={drug} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
