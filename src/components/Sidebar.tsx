import { Menu, Search, Plus, MessageSquare, User } from 'lucide-react';
import { useState } from 'react';

interface SidebarProps {
  chats: Array<{ id: string; title: string }>;
  activeChat: string;
  onChatSelect: (id: string) => void;
  onNewChat: () => void;
  onNewUser: () => void;
  onProfileClick: () => void;
  activeView: 'chat' | 'profile';
}

export function Sidebar({ chats, activeChat, onChatSelect, onNewChat, onNewUser, onProfileClick, activeView }: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredChats = chats.filter(chat =>
    chat.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-64 h-screen bg-white border-r border-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Menu className="w-5 h-5 text-gray-600" />
            <h1 className="font-semibold text-gray-900">Health Advisor</h1>
          </div>
          <button
            type="button"
            onClick={onNewChat}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-3">
          <p className="text-xs font-medium text-gray-500 px-3 mb-2">Chats</p>
          {filteredChats.map((chat) => (
            <button
              type="button"
              key={chat.id}
              onClick={() => onChatSelect(chat.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${
                activeChat === chat.id && activeView === 'chat'
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <MessageSquare className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{chat.title}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 border-t border-gray-200 space-y-2">
        <button
          type="button"
          onClick={onNewUser}
          className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 text-gray-700 hover:bg-gray-50"
        >
          <Plus className="w-4 h-4 flex-shrink-0" />
          <span>New User</span>
        </button>

        <button
          type="button"
          onClick={onProfileClick}
          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${
            activeView === 'profile'
              ? 'bg-gray-100 text-gray-900'
              : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <User className="w-4 h-4 flex-shrink-0" />
          <span>User Profile</span>
        </button>
      </div>
    </div>
  );
}
