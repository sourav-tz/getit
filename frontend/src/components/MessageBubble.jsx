import { useState, useRef } from 'react';
import { Play, Pause, ImageIcon } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function MessageBubble({ message, isOwn }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play();
    setPlaying((p) => !p);
  };

  return (
    <div className={`flex mb-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[75%] rounded-2xl px-3 py-2 ${
          isOwn
            ? 'bg-brand-500 text-white rounded-br-sm'
            : 'bg-white text-gray-800 rounded-bl-sm shadow-sm'
        }`}
      >
        {message.type === 'text' && (
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.text}</p>
        )}

        {message.type === 'image' && (
          <a href={message.mediaUrl} target="_blank" rel="noopener noreferrer">
            <img
              src={message.mediaUrl}
              alt="Shared photo"
              className="max-w-full rounded-xl"
              loading="lazy"
              style={{ maxHeight: '240px', objectFit: 'cover' }}
            />
          </a>
        )}

        {message.type === 'voice' && (
          <div className="flex items-center gap-2 min-w-[120px]">
            <button
              onClick={toggleAudio}
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                isOwn ? 'bg-white/20' : 'bg-brand-100'
              }`}
            >
              {playing
                ? <Pause size={14} className={isOwn ? 'text-white' : 'text-brand-600'} />
                : <Play  size={14} className={isOwn ? 'text-white' : 'text-brand-600'} />
              }
            </button>
            <div className={`h-0.5 flex-1 rounded ${isOwn ? 'bg-white/40' : 'bg-gray-200'}`} />
            {message.duration && (
              <span className={`text-xs shrink-0 ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>
                {Math.round(message.duration)}s
              </span>
            )}
            <audio ref={audioRef} src={message.mediaUrl} onEnded={() => setPlaying(false)} className="hidden" />
          </div>
        )}

        <p className={`text-[10px] mt-1 ${isOwn ? 'text-white/60 text-right' : 'text-gray-400'}`}>
          {formatDistanceToNow(new Date(message.createdAt), { addSuffix: false })}
        </p>
      </div>
    </div>
  );
}
