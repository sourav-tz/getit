import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { getChats } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

export default function ChatList() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: chats = [], isLoading } = useQuery({
    queryKey: ['chats'],
    queryFn: getChats,
    refetchInterval: 10000,
  });

  const otherParticipant = (chat) => chat.participants?.find((p) => p._id !== user?._id);

  return (
    <div className="min-h-screen bg-gray-50 max-w-lg mx-auto">
      <div className="bg-white px-4 pt-12 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="btn-ghost btn-sm">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-lg font-bold text-gray-800">Messages</h1>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-0">
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex gap-3 p-4 border-b border-gray-100 animate-pulse">
              <div className="w-12 h-12 bg-gray-200 rounded-full shrink-0" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-3 bg-gray-200 rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && chats.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <MessageCircle size={40} className="mb-3 opacity-30" />
          <p className="font-medium">No conversations yet</p>
          <p className="text-sm mt-1">Hire a worker to start chatting</p>
        </div>
      )}

      <div className="bg-white">
        {chats.map((chat) => {
          const other  = otherParticipant(chat);
          const unread = chat.unreadCount?.[user?._id] || 0;
          return (
            <Link
              key={chat._id}
              to={`/chats/${chat._id}`}
              className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 hover:bg-gray-50 transition-colors"
            >
              <div className="relative shrink-0">
                <img
                  src={other?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(other?.name || '?')}&size=48&background=8b4513&color=fff`}
                  className="w-12 h-12 rounded-full object-cover"
                  alt={other?.name}
                />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-brand-500 rounded-full flex items-center justify-center text-white text-[10px] font-bold px-1">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={`text-sm truncate ${unread > 0 ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                    {other?.name || 'Unknown'}
                  </p>
                  {chat.lastMessage?.at && (
                    <p className="text-[10px] text-gray-400 shrink-0 ml-2">
                      {formatDistanceToNow(new Date(chat.lastMessage.at), { addSuffix: false })}
                    </p>
                  )}
                </div>
                <p className={`text-xs truncate mt-0.5 ${unread > 0 ? 'text-gray-700' : 'text-gray-400'}`}>
                  {chat.lastMessage?.text || (chat.job ? `Job: ${chat.job.title}` : 'Start a conversation')}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
