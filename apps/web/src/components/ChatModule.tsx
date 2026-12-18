import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Send, MessageSquare, Users, ShieldAlert } from 'lucide-react';

interface Message {
  _id: string;
  senderName: string;
  message: string;
  roomId: string;
  createdAt: string;
}

export const ChatModule: React.FC = () => {
  const [activeRoom, setActiveRoom] = useState('lounge');
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const userRole = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}').role || 'student';
    } catch {
      return 'student';
    }
  })();

  const rooms = [
    { id: 'lounge', name: 'Student-Tutor Lounge', desc: 'General discussion room for all learners' },
    { id: 'tutors', name: 'Tutors & Admins Desk', desc: 'Private room for teachers and staff only' }
  ].filter(room => room.id !== 'tutors' || userRole !== 'student');

  const fetchMessages = async (roomId: string) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/chats/${roomId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setMessages(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(activeRoom);
    
    // Poll for new messages every 3 seconds to mock websocket refresh safely
    const interval = setInterval(() => {
      fetchMessages(activeRoom);
    }, 3000);

    return () => clearInterval(interval);
  }, [activeRoom]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const token = localStorage.getItem('token');
    const userString = localStorage.getItem('user');
    const user = userString ? JSON.parse(userString) : null;
    const senderName = user ? user.name : 'Learner';

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/chats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          senderName,
          message: newMessage,
          roomId: activeRoom
        })
      });
      if (res.ok) {
        setNewMessage('');
        fetchMessages(activeRoom);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden h-[75vh] min-h-[500px]">
      {/* Sidebar Lobby */}
      <div className="md:col-span-1 border-r border-slate-200 p-4 space-y-4 bg-slate-55 flex flex-col">
        <h3 className="font-bold text-xs text-slate-400 uppercase tracking-wider">Chat Lobbies</h3>
        <div className="space-y-2 flex-1">
          {rooms.map(room => (
            <button
              key={room.id}
              onClick={() => setActiveRoom(room.id)}
              className={`w-full text-left p-3 rounded-xl transition-all ${
                activeRoom === room.id 
                  ? 'bg-blue-50 border-l-4 border-blue-600 text-blue-800' 
                  : 'hover:bg-slate-50 text-slate-600'
              }`}
            >
              <h4 className="font-bold text-xs flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 shrink-0" /> {room.name}
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">{room.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Conversation Log */}
      <div className="md:col-span-3 flex flex-col justify-between h-full bg-slate-20">
        {/* Room Header */}
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-white">
          <div>
            <h4 className="font-bold text-xs text-slate-800">{rooms.find(r => r.id === activeRoom)?.name}</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">{rooms.find(r => r.id === activeRoom)?.desc}</p>
          </div>
          <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
            <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-ping"></span> Live Lobbies
          </span>
        </div>

        {/* Conversation Logs */}
        <div className="flex-1 min-h-0 p-4 overflow-y-scroll space-y-4 bg-slate-50 relative custom-scrollbar">
          {loading && messages.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center bg-white/50 z-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              <MessageSquare className="h-8 w-8 mx-auto mb-2 text-slate-300" /> Start typing your doubts here to initiate conversation.
            </div>
          ) : (
            messages.map(msg => {
              const userString = localStorage.getItem('user');
              const currentUser = userString ? JSON.parse(userString) : null;
              const isMe = msg.senderName === (currentUser?.name || 'Learner');

              return (
                <div key={msg._id} className={`flex flex-col space-y-1 ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className={`flex items-baseline gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className="h-6 w-6 bg-slate-200 rounded-full flex items-center justify-center shrink-0">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">{msg.senderName.charAt(0)}</span>
                    </div>
                    <span className="font-bold text-xs text-slate-700">{msg.senderName}</span>
                    <span className="text-[9px] text-slate-400">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className={`rounded-2xl p-3 text-xs font-sans shadow-sm w-fit max-w-[80%] break-words whitespace-pre-wrap ${
                    isMe 
                      ? 'bg-blue-600 text-white rounded-tr-sm' 
                      : 'bg-white border border-slate-200 text-slate-700 rounded-tl-sm'
                  }`}>
                    {msg.message}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input box */}
        <form onSubmit={handleSend} className="p-4 border-t border-slate-200 bg-white flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            placeholder="Type your message here..."
            className="flex-1 border border-slate-200 rounded-lg px-4 py-2 text-xs outline-none focus:border-blue-500 font-sans"
          />
          <Button type="submit" className="bg-blue-600 hover:bg-blue-700 h-9 px-3 shrink-0">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
};
