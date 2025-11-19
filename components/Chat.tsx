import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '@livekit/components-react';
import { Send, X, MessageSquare } from 'lucide-react';

interface ChatProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Chat: React.FC<ChatProps> = ({ isOpen, onClose }) => {
  // useChat handles sending/receiving data messages on the 'chat' topic
  const { send, chatMessages, isSending } = useChat();
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const onSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isSending) return;
    
    try {
        await send(message);
        setMessage('');
    } catch (err) {
        console.error("Error sending message", err);
    }
  };

  // Quick emojis
  const addEmoji = (emoji: string) => {
    setMessage((prev) => prev + emoji);
  };

  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-0 bottom-0 w-full md:w-80 bg-slate-900/95 backdrop-blur border-l border-slate-700 z-40 flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
      <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800/50">
        <h3 className="font-semibold text-white flex items-center gap-2">
            <MessageSquare size={18} className="text-cyan-400" />
            Chat Meeting
        </h3>
        <button onClick={onClose} className="text-slate-400 hover:text-white">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatMessages.length === 0 && (
            <div className="text-center text-slate-500 mt-10 text-sm">
                Nu există mesaje încă. Spune salut! 👋
            </div>
        )}
        {chatMessages.map((msg) => {
            const isMe = msg.from?.isLocal;
            return (
                <div key={msg.timestamp} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className={`flex items-baseline gap-2 mb-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                        <span className="text-xs font-bold text-slate-300">{msg.from?.name || msg.from?.identity}</span>
                        <span className="text-[10px] text-slate-500">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                    <div className={`px-4 py-2 rounded-2xl max-w-[85%] text-sm break-words ${
                        isMe 
                        ? 'bg-cyan-600 text-white rounded-tr-none' 
                        : 'bg-slate-700 text-slate-200 rounded-tl-none'
                    }`}>
                        {msg.message}
                    </div>
                </div>
            );
        })}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-slate-700 bg-slate-800">
        <div className="flex gap-2 mb-2 overflow-x-auto pb-2 scrollbar-hide">
            {['👍', '👏', '❤️', '😂', '😮', '👋'].map(emoji => (
                <button 
                    key={emoji} 
                    type="button"
                    onClick={() => addEmoji(emoji)}
                    className="bg-slate-700 hover:bg-slate-600 rounded-full w-8 h-8 flex items-center justify-center text-sm transition-colors flex-shrink-0"
                >
                    {emoji}
                </button>
            ))}
        </div>
        <form onSubmit={onSend} className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Scrie un mesaj..."
            className="flex-1 bg-slate-900 text-white border border-slate-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500"
          />
          <button 
            type="submit" 
            disabled={!message.trim() || isSending}
            className="bg-cyan-600 hover:bg-cyan-700 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg p-2 transition-colors"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};