import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Camera, Mic, MicOff, Send, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { getChat, getChatMessages, sendImageMessage, sendVoiceMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import MessageBubble from '../components/MessageBubble';

export default function ChatRoom() {
  const { id } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [messages,    setMessages]    = useState([]);
  const [text,        setText]        = useState('');
  const [sending,     setSending]     = useState(false);
  const [typingUser,  setTypingUser]  = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const bottomRef      = useRef(null);
  const typingTimer    = useRef(null);
  const mediaRecorder  = useRef(null);
  const audioChunks    = useRef([]);

  const { data: chat } = useQuery({
    queryKey: ['chat', id],
    queryFn: () => getChat(id),
  });

  useQuery({
    queryKey: ['messages', id],
    queryFn: () => getChatMessages(id),
    onSuccess: (data) => setMessages(data),
  });

  const other = chat?.participants?.find((p) => p._id !== user?._id);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('join_chat', { chatId: id });

    const onMessage = (msg) => setMessages((prev) => prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]);
    const onTyping  = ({ userId, isTyping: t }) => { if (userId !== user?._id) setTypingUser(t ? userId : null); };

    socket.on('new_message', onMessage);
    socket.on('typing', onTyping);
    return () => {
      socket.emit('leave_chat', { chatId: id });
      socket.off('new_message', onMessage);
      socket.off('typing', onTyping);
    };
  }, [socket, id, user?._id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = useCallback(() => {
    if (!text.trim() || !socket) return;
    socket.emit('send_message', { chatId: id, text: text.trim() });
    setText('');
  }, [text, socket, id]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleTextChange = (e) => {
    setText(e.target.value);
    if (socket) {
      socket.emit('typing_start', { chatId: id });
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => socket.emit('typing_stop', { chatId: id }), 1500);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setSending(true);
    try {
      const msg = await sendImageMessage(id, fd);
      setMessages((prev) => [...prev, msg]);
    } catch { toast.error('Failed to send image'); }
    finally { setSending(false); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current   = [];
      mediaRecorder.current.ondataavailable = (e) => audioChunks.current.push(e.data);
      mediaRecorder.current.onstop = async () => {
        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const fd   = new FormData();
        fd.append('voice', blob, 'voice.webm');
        setSending(true);
        try {
          const msg = await sendVoiceMessage(id, fd);
          setMessages((prev) => [...prev, msg]);
        } catch { toast.error('Failed to send voice note'); }
        finally { setSending(false); stream.getTracks().forEach((t) => t.stop()); }
      };
      mediaRecorder.current.start();
      setIsRecording(true);
    } catch { toast.error('Microphone access denied'); }
  };

  const stopRecording = () => { mediaRecorder.current?.stop(); setIsRecording(false); };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-3 border-b border-gray-100 flex items-center gap-3 sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="btn-ghost btn-sm shrink-0">
          <ArrowLeft size={18} />
        </button>
        <img
          src={other?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(other?.name || '?')}&size=40&background=8b4513&color=fff`}
          className="w-10 h-10 rounded-full object-cover shrink-0"
          alt=""
        />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-800 truncate">{other?.name || 'Chat'}</p>
          {chat?.job && <p className="text-xs text-gray-500 truncate">Job: {chat.job.title}</p>}
        </div>
        {chat?.job && (
          <Link to={`/jobs/${chat.job._id}`} className="btn-ghost btn-sm shrink-0">
            <ExternalLink size={15} className="text-brand-600" />
          </Link>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {messages.map((msg) => (
          <MessageBubble
            key={msg._id}
            message={msg}
            isOwn={msg.sender?._id === user?._id || msg.sender === user?._id}
          />
        ))}
        {typingUser && (
          <div className="flex gap-2 items-center text-gray-400 text-xs pl-2">
            <span className="flex gap-0.5">
              <span className="animate-bounce" style={{ animationDelay: '0ms' }}>•</span>
              <span className="animate-bounce" style={{ animationDelay: '150ms' }}>•</span>
              <span className="animate-bounce" style={{ animationDelay: '300ms' }}>•</span>
            </span>
            typing
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="bg-white border-t border-gray-100 px-3 py-2 safe-bottom">
        <div className="flex items-end gap-2">
          <label className="shrink-0 cursor-pointer p-2 rounded-xl hover:bg-gray-100 transition-colors">
            <Camera size={20} className="text-gray-500" />
            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </label>

          <button
            className={`shrink-0 p-2 rounded-xl transition-colors ${
              isRecording ? 'bg-red-100 text-red-500 animate-pulse' : 'hover:bg-gray-100 text-gray-500'
            }`}
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
            title="Hold to record voice note"
          >
            {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          <textarea
            className="flex-1 input resize-none py-2 text-sm max-h-24"
            rows={1}
            placeholder={isRecording ? 'Recording…' : 'Type a message…'}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            disabled={isRecording || sending}
          />

          <button
            className="shrink-0 p-2 rounded-xl bg-brand-500 hover:bg-brand-600 transition-colors disabled:opacity-40"
            onClick={handleSend}
            disabled={!text.trim() || sending}
          >
            <Send size={18} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
