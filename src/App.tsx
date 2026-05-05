import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageCircle, 
  Users, 
  Search, 
  Settings, 
  Plus, 
  Send, 
  Image as ImageIcon, 
  Phone, 
  Video, 
  X, 
  MoreVertical,
  ChevronLeft,
  Smile,
  ShieldCheck,
  Disc,
  CircleDashed,
  Bell,
  Trash2,
  Lock,
  Globe,
  Camera,
  Heart
} from 'lucide-react';
import { AuthProvider, useAuth } from './services/useAuth';
import { chatService, userService } from './services/chatService';
import { statusService, discoveryService, fileService } from './services/extraServices';
import { encryptMessage, decryptMessage } from './services/encryptionService';
import { Toaster, toast } from 'sonner';
import { format } from 'date-fns';

// --- Types ---
type ViewMode = 'chats' | 'discovery' | 'status' | 'settings';

// --- Components ---

const NavRail = ({ view, setView }: { view: ViewMode, setView: (v: ViewMode) => void }) => {
  const { profile } = useAuth();
  return (
    <nav className="w-16 h-full bg-slate-900 flex flex-col items-center py-6 space-y-8 text-slate-400 z-30 shrink-0">
      <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl mb-4 shadow-lg shadow-indigo-500/20">
        C
      </div>
      <button 
        onClick={() => setView('chats')} 
        className={`p-2 rounded-lg transition-all ${view === 'chats' ? 'bg-slate-800 text-white' : 'hover:text-white'}`}
      >
        <MessageCircle size={24} />
      </button>
      <button 
        onClick={() => setView('discovery')} 
        className={`p-2 rounded-lg transition-all ${view === 'discovery' ? 'bg-slate-800 text-white' : 'hover:text-white'}`}
      >
        <Globe size={24} />
      </button>
      <button 
        onClick={() => setView('status')} 
        className={`p-2 rounded-lg transition-all ${view === 'status' ? 'bg-slate-800 text-white' : 'hover:text-white'}`}
      >
        <CircleDashed size={24} />
      </button>
      <div className="mt-auto mb-6 flex flex-col space-y-6">
        <button 
          onClick={() => setView('settings')} 
          className={`w-10 h-10 rounded-full border-2 overflow-hidden transition-all ${view === 'settings' ? 'border-indigo-500 shadow-lg shadow-indigo-500/30' : 'border-transparent hover:border-slate-600'}`}
        >
          <img src={profile?.photoURL} className="w-full h-full object-cover" />
        </button>
      </div>
    </nav>
  );
};

const Sidebar = ({ onSelectChat, activeChatId, view }: { onSelectChat: (chat: any) => void, activeChatId: string | null, view: ViewMode }) => {
  const { user } = useAuth();
  const [chats, setChats] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    return chatService.getMyChats(user.uid, setChats);
  }, [user]);

  const handleSearch = async (val: string) => {
    setSearchTerm(val);
    if (val.length > 2) {
      setIsSearching(true);
      const results = await userService.searchUsers(val);
      setSearchResults(results.filter(u => u.uid !== user?.uid));
    } else {
      setIsSearching(false);
    }
  };

  const startChat = async (recipient: any) => {
    if (!user) return;
    const chat = await chatService.getOrCreateDirectChat(user.uid, recipient.uid);
    onSelectChat({ ...chat, recipient });
    setIsSearching(false);
    setSearchTerm('');
  };

  return (
    <aside className="w-80 h-full border-r border-slate-200 flex flex-col bg-white shrink-0">
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 capitalize">
            {view === 'chats' ? 'Messages' : view}
          </h1>
          <button 
            onClick={() => searchInputRef.current?.focus()}
            className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
          >
            <Plus size={18} />
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            ref={searchInputRef}
            type="text" 
            placeholder="Search contacts..." 
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-slate-100 border-none rounded-xl py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
        <AnimatePresence mode="popLayout" initial={false}>
          {isSearching ? (
             searchResults.map(u => (
              <motion.div 
                key={u.uid}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => startChat(u)}
                className="flex items-center p-3 hover:bg-slate-50 rounded-2xl cursor-pointer transition-colors"
              >
                <img src={u.photoURL} className="w-12 h-12 rounded-full border-2 border-white shadow-sm" />
                <div className="ml-3 flex-1">
                  <p className="font-semibold text-slate-900 text-sm">{u.displayName}</p>
                  <p className="text-xs text-slate-500 truncate">{u.status}</p>
                </div>
              </motion.div>
             ))
          ) : view === 'discovery' ? (
             <DiscoveryFeed startChat={startChat} />
          ) : view === 'status' ? (
             <StatusFeed />
          ) : (
            chats.map(chat => {
              const otherId = chat.participants.find((p: string) => p !== user?.uid);
              return (
                <ChatItem 
                  key={chat.id} 
                  chat={chat} 
                  otherId={otherId} 
                  isActive={activeChatId === chat.id} 
                  onClick={() => onSelectChat(chat)} 
                />
              );
            })
          )}
        </AnimatePresence>
      </div>

      <div className="p-4 border-t border-slate-100 flex items-center justify-center space-x-2 text-[10px] text-slate-400 uppercase tracking-widest font-bold">
        <Lock size={12} />
        <span>End-to-end encrypted</span>
      </div>
    </aside>
  );
};

const ChatItem = ({ chat, otherId, isActive, onClick }: any) => {
  const [otherUser, setOtherUser] = useState<any>(null);

  useEffect(() => {
    userService.getProfile(otherId).then(setOtherUser);
  }, [otherId]);

  return (
    <div 
      onClick={() => onClick()}
      className={`flex items-center p-3 rounded-2xl cursor-pointer transition-all ${isActive ? 'bg-indigo-50 shadow-sm' : 'hover:bg-slate-50'}`}
    >
      <div className="relative">
        <div className="w-12 h-12 bg-slate-200 rounded-full border-2 border-white overflow-hidden shadow-sm">
           <img 
            src={otherUser?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherId}`} 
            className="w-full h-full object-cover" 
          />
        </div>
        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
      </div>
      <div className="ml-3 flex-1 overflow-hidden">
        <div className="flex justify-between items-baseline mb-0.5">
          <span className={`font-semibold text-sm truncate ${isActive ? 'text-slate-900' : 'text-slate-700'}`}>{otherUser?.displayName || '...'}</span>
          <span className={`text-[10px] ${isActive ? 'text-indigo-600 font-medium' : 'text-slate-400'}`}>{chat.lastMessage ? format(chat.lastMessage.createdAt?.toDate() || new Date(), 'h:mm a') : ''}</span>
        </div>
        <div className="flex items-center gap-1">
           <p className={`text-[11px] truncate ${isActive ? 'text-indigo-600 font-medium' : 'text-slate-500'}`}>
             {chat.lastMessage?.type === 'photo' ? 'Sent a photo' : chat.lastMessage?.type === 'text' ? 'Secure message' : 'New chat'}
           </p>
        </div>
      </div>
    </div>
  );
};

const DiscoveryFeed = ({ startChat }: { startChat: (u: any) => void }) => {
  const { user } = useAuth();
  const [feed, setFeed] = useState<any[]>([]);

  useEffect(() => {
    discoveryService.getFeed().then(setFeed);
    // Mocking some data if empty
    if (feed.length === 0) {
      setFeed([
        { id: '1', title: 'Tech Community', type: 'community', description: 'Discuss the latest in AI and Web3.', photoURL: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=200' },
        { id: '2', title: 'Designers Hub', type: 'community', description: 'A place for UI/UX enthusiasts.', photoURL: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&q=80&w=200' },
        { id: '3', displayName: 'Jane Cooper', type: 'profile', status: 'Designer & Dreamer', photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane', uid: 'mock_jane' },
      ]);
    }
  }, []);

  return (
    <div className="p-4 space-y-6">
      <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Public Feed</h3>
      {feed.map(item => (
        <motion.div 
          key={item.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="group relative overflow-hidden rounded-2xl bg-slate-50 p-3 hover:shadow-lg hover:shadow-indigo-500/5 transition-all cursor-pointer border border-slate-100"
          onClick={() => item.type === 'profile' ? startChat(item) : toast.info('Community joining coming soon!')}
        >
          <div className="flex items-center gap-3">
             <img src={item.photoURL} className="w-14 h-14 rounded-xl object-cover shadow-sm" />
             <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-900 text-sm truncate">{item.title || item.displayName}</p>
                <p className="text-[10px] text-slate-500 line-clamp-2">{item.description || item.status}</p>
             </div>
             <ChevronLeft size={16} className="rotate-180 text-slate-300 group-hover:text-indigo-500 transition-colors" />
          </div>
        </motion.div>
      ))}
    </div>
  );
};

const StatusFeed = () => {
  const { user } = useAuth();
  const [statuses, setStatuses] = useState<any[]>([]);

  useEffect(() => {
    return statusService.listenStatuses(setStatuses);
  }, []);

  const postStatus = () => {
    const content = prompt('What is on your mind?');
    if (content && user) {
      statusService.uploadStatus(user.uid, content);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recent Status</h3>
        <button onClick={postStatus} className="p-1.5 bg-indigo-600 text-white rounded-lg shadow-md shadow-indigo-200"><Plus size={16} /></button>
      </div>
      <div className="grid grid-cols-2 gap-3">
         {statuses.map(s => (
           <motion.div 
            key={s.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="aspect-[3/4] bg-slate-800 rounded-2xl overflow-hidden relative group border-2 border-white shadow-sm"
           >
              {s.photoURL ? (
                 <img src={s.photoURL} className="w-full h-full object-cover opacity-60" />
              ) : (
                <div className="w-full h-full bg-slate-900 flex items-center justify-center p-4">
                  <p className="text-[10px] text-white font-medium text-center italic">"{s.content}"</p>
                </div>
              )}
              <div className="absolute top-2 left-2 flex items-center gap-2">
                 <div className="w-6 h-6 rounded-full border-2 border-white overflow-hidden shadow-sm">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${s.userId}`} className="w-full h-full" />
                 </div>
              </div>
           </motion.div>
         ))}
      </div>
    </div>
  );
};

const CallInterface = ({ type, otherUser, onEnd }: any) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-xl flex flex-col items-center justify-between p-12 text-white">
      <div className="flex flex-col items-center gap-6 mt-12">
        <div className="w-32 h-32 rounded-full border-4 border-slate-700 p-1 relative">
           <img src={otherUser?.photoURL} className="w-full h-full rounded-full object-cover" />
           <motion.div 
            animate={{ scale: [1, 1.2, 1] }} 
            transition={{ repeat: Infinity, duration: 2 }}
            className="absolute inset-0 rounded-full border-4 border-indigo-500/50"
           ></motion.div>
        </div>
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">{otherUser?.displayName}</h2>
          <p className="text-indigo-400 font-mono text-sm mt-2 tracking-widest uppercase">
            {type === 'video' ? 'Video calling...' : 'Voice calling...'}
          </p>
        </div>
      </div>
      
      {type === 'video' && (
        <div className="flex-1 w-full max-w-2xl bg-slate-800 rounded-3xl overflow-hidden mt-8 shadow-2xl relative">
             <div className="absolute bottom-4 right-4 w-40 h-56 bg-slate-700 rounded-2xl border-2 border-slate-600 shadow-lg overflow-hidden">
                <div className="w-full h-full flex items-center justify-center bg-slate-900">
                    <Camera size={24} className="text-slate-600 animate-pulse" />
                </div>
             </div>
             <div className="w-full h-full flex items-center justify-center bg-slate-900/50 italic text-slate-500 font-mono text-xs">
                Waiting for peer connection...
             </div>
        </div>
      )}

      <div className="flex items-center gap-8 mb-12">
        <button className="w-14 h-14 bg-slate-800 rounded-full flex items-center justify-center hover:bg-slate-700 transition-colors"><MicToggle /></button>
        <button 
          onClick={onEnd}
          className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-all hover:scale-110 shadow-lg shadow-red-500/20"
        >
          <X size={32} />
        </button>
        <button className="w-14 h-14 bg-slate-800 rounded-full flex items-center justify-center hover:bg-slate-700 transition-colors"><Camera size={24} /></button>
      </div>
    </div>
  );
};

const MicToggle = () => {
    const [on, setOn] = useState(true);
    return <button onClick={() => setOn(!on)} className={on ? 'text-white' : 'text-slate-500'}>{on ? <Bell size={24} /> : <Trash2 size={24} />}</button>
}

const MessageView = ({ chat }: { chat: any }) => {
  const { user, profile, keys } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [otherUser, setOtherUser] = useState<any>(null);
  const [activeCall, setActiveCall] = useState<'video' | 'voice' | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const otherId = chat.participants.find((p: string) => p !== user?.uid) || user?.uid;
    userService.getProfile(otherId).then(setOtherUser);
    
    return chatService.listenMessages(chat.id, (msgs) => {
       setMessages(msgs);
       setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }), 200);
    });
  }, [chat, user]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim()) return;
    if (!otherUser?.publicKey || !keys) {
      toast.error('Recipient hasn’t established a secure key session yet.');
      return;
    }

    try {
      const encrypted = await encryptMessage(text, otherUser.publicKey, keys.privateKey);
      await chatService.sendMessage(chat.id, user!.uid, encrypted);
      setText('');
    } catch (err) {
      toast.error('Encryption failed');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !otherUser?.publicKey || !keys) return;

    const loadingId = toast.loading('Uploading secure photo...');
    try {
      const url = await fileService.uploadFile(file, `chats/${chat.id}`);
      // Encrypt the URL so only recipient can see it
      const encrypted = await encryptMessage(url, otherUser.publicKey, keys.privateKey);
      await chatService.sendMessage(chat.id, user!.uid, encrypted, 'photo');
      toast.success('Sent!', { id: loadingId });
    } catch (err) {
      toast.error('Upload failed', { id: loadingId });
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 relative overflow-hidden">
      {activeCall && <CallInterface type={activeCall} otherUser={otherUser} onEnd={() => setActiveCall(null)} />}
      
      {/* Header */}
      <div className="p-4 border-b border-slate-200 bg-white/80 backdrop-blur-xl flex items-center justify-between sticky top-0 z-10 shadow-sm px-8">
        <div className="flex items-center gap-3">
          <button className="md:hidden p-2 -ml-2 text-slate-400"><ChevronLeft /></button>
          <div className="relative">
            <img src={otherUser?.photoURL} className="w-10 h-10 rounded-full border-2 border-white shadow-sm" />
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></div>
          </div>
          <div>
            <p className="font-bold text-slate-900 leading-none text-sm">{otherUser?.displayName}</p>
            <p className="text-[10px] text-green-500 mt-1 font-bold flex items-center gap-1">
               <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Online • Secure Tunnel
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setActiveCall('voice')} className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"><Phone size={20} /></button>
          <button onClick={() => setActiveCall('video')} className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"><Video size={20} /></button>
          <div className="h-6 w-[1px] bg-slate-200 mx-2 self-center"></div>
          <button className="p-2.5 text-slate-400 hover:text-slate-600 transition-all"><MoreVertical size={20} /></button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 flex flex-col gap-8 scroll-smooth">
        <div className="flex justify-center">
           <span className="px-3 py-1 bg-slate-200 rounded-full text-[10px] text-slate-500 font-bold uppercase tracking-wider">Today</span>
        </div>
        {messages.map((m) => (
          <MessageBubble 
            key={m.id} 
            message={m} 
            isMe={m.senderId === user?.uid} 
            senderPublicKey={otherUser?.publicKey}
            chatId={chat.id}
          />
        ))}
      </div>

      {/* Input Area */}
      <div className="p-6 bg-white border-t border-slate-200">
        <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept="image/*" />
        <div className="flex items-center bg-slate-100 rounded-2xl px-4 py-3 max-w-4xl mx-auto">
          <button 
            type="button" 
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
          >
            <Plus size={24} />
          </button>
          <form onSubmit={handleSend} className="flex-1 flex items-center">
            <input 
              type="text" 
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 bg-transparent border-none focus:ring-0 px-4 text-sm"
            />
            <div className="flex items-center space-x-3">
              <button type="button" className="text-slate-400 hover:text-indigo-600">
                <Smile size={24} />
              </button>
              <button 
                type="submit" 
                disabled={!text.trim()}
                className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-200 hover:scale-105 active:scale-95 transition-all disabled:opacity-30 disabled:scale-100"
              >
                <Send size={20} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const MessageBubble = ({ message, isMe, senderPublicKey, chatId }: any) => {
  const { keys, user } = useAuth();
  const [decrypted, setDecrypted] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showReactions, setShowReactions] = useState(false);

  useEffect(() => {
    if (!keys || !senderPublicKey) {
      setLoading(false);
      return;
    }

    const decrypt = async () => {
      try {
        const text = await decryptMessage(message.encryptedContent, message.encryptionIv, senderPublicKey, keys.privateKey);
        setDecrypted(text);
      } catch (e) {
        console.error('Decryption failed:', e);
        setDecrypted('[Secure Message]');
      } finally {
        setLoading(false);
      }
    };
    decrypt();
  }, [message, keys, senderPublicKey]);

  const toggleReaction = (emoji: string) => {
    if (user?.uid) {
      chatService.toggleReaction(chatId, message.id, user.uid, emoji);
      setShowReactions(false);
    }
  };

  const commonEmojis = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={`flex flex-col group ${isMe ? 'items-end' : 'items-start'}`}
    >
      <div className="relative">
        <div 
          onClick={() => setShowReactions(!showReactions)}
          className={`max-w-md shadow-sm overflow-hidden p-4 cursor-pointer relative transition-all active:scale-[0.98] ${isMe ? 'bg-indigo-600 text-white rounded-2xl rounded-br-none shadow-lg shadow-indigo-100' : 'bg-white text-slate-700 rounded-2xl rounded-bl-none border border-slate-200 shadow-sm'}`}
        >
          {message.type === 'photo' && !loading && decrypted && (
            <img src={decrypted} className="w-full max-h-64 object-cover cursor-pointer hover:opacity-90 transition-opacity mb-2 rounded-lg" onClick={() => window.open(decrypted)} />
          )}
          <div className="text-sm leading-relaxed">
            {loading ? (
               <div className="flex gap-2 items-center text-slate-400 italic text-[10px]">
                  <Disc className="animate-spin" size={10} /> SECURING...
               </div>
            ) : message.type === 'photo' ? null : decrypted}
          </div>
        </div>

        {/* Reaction Picker */}
        <AnimatePresence>
          {showReactions && (
            <motion.div 
              initial={{ opacity: 0, y: 5, scale: 0.9 }}
              animate={{ opacity: 1, y: -5, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`absolute bottom-full mb-2 flex bg-white border border-slate-200 p-1.5 rounded-full shadow-xl z-50 ${isMe ? 'right-0' : 'left-0'}`}
            >
              {commonEmojis.map(e => (
                <button 
                  key={e} 
                  onClick={(ev) => { ev.stopPropagation(); toggleReaction(e); }}
                  className="p-2 hover:bg-slate-100 rounded-full transition-transform hover:scale-125 focus:outline-none text-xl"
                >
                  {e}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Rendered Reactions */}
      {message.reactions && Object.keys(message.reactions).length > 0 && (
         <div className={`flex flex-wrap gap-1 mt-1.5 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
            {Object.entries(message.reactions).map(([emoji, users]: [string, any]) => (
              <button 
                key={emoji}
                onClick={() => toggleReaction(emoji)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all ${users.includes(user?.uid) ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'}`}
              >
                <span>{emoji}</span>
                <span>{users.length}</span>
              </button>
            ))}
         </div>
      )}

      <div className="flex items-center gap-1.5 mt-2 px-1">
        <span className="text-[10px] text-slate-400 font-bold tracking-tight">
          {message.createdAt ? format(message.createdAt.toDate(), 'h:mm a') : '...'}
        </span>
        {isMe && (
          <svg className="w-3 h-3 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
    </motion.div>
  );
};

const SettingsView = () => {
    const { profile, logout } = useAuth();
    return (
        <div className="flex-1 flex flex-col h-full bg-white p-8 max-w-2xl border-l border-slate-200 overflow-y-auto w-full">
            <h1 className="text-3xl font-bold text-slate-900 mb-8 tracking-tight">Settings</h1>
            <div className="flex flex-col items-center gap-6 mb-12">
                <div className="relative group">
                    <img src={profile?.photoURL} className="w-32 h-32 rounded-[2rem] object-cover shadow-2xl border-4 border-slate-50" />
                    <button className="absolute inset-0 bg-indigo-600/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-[2rem] flex items-center justify-center text-white"><Camera /></button>
                </div>
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-slate-900">{profile?.displayName}</h2>
                    <p className="text-slate-400 text-sm">{profile?.email}</p>
                </div>
            </div>
            
            <div className="space-y-6">
                <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Display Name</label>
                    <input type="text" defaultValue={profile?.displayName} className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-100 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all" />
                </div>
                <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Status Mission</label>
                    <input type="text" defaultValue={profile?.status} className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-100 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all" />
                </div>
                <div className="pt-8 space-y-4">
                    <button onClick={logout} className="w-full py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-colors">Terminate Node Session</button>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <div className="flex items-center justify-between mb-2">
                             <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Encyption Engine</span>
                             <span className="text-[10px] font-bold text-green-500 bg-green-50 px-2 py-0.5 rounded-full uppercase">Active</span>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-relaxed font-medium">Your node is running with AES-256 GCM + ECDH security. All outgoing synchronization is encrypted locally before broadcast.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const AppContent = () => {
  const { user, loading, login, loginLoading } = useAuth() as any;
  const [activeChat, setActiveChat] = useState<any>(null);
  const [view, setView] = useState<ViewMode>('chats');

  if (loading) return (
    <div className="h-screen w-full flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <Disc className="animate-spin text-indigo-600" size={48} />
        <p className="text-[10px] text-slate-500 font-mono tracking-[0.3em] uppercase">Initialising Conversize Node...</p>
      </div>
    </div>
  );

  if (!user) return (
    <div className="h-screen w-full flex items-center justify-center bg-slate-900 p-6">
      <div className="max-w-md w-full bg-white rounded-[40px] p-10 shadow-2xl flex flex-col items-center text-center">
        <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center mb-8 relative">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 10, ease: 'linear' }} className="absolute inset-0 border-2 border-dashed border-indigo-200 rounded-3xl"></motion.div>
            <ShieldCheck className="text-indigo-600" size={38} />
        </div>
        <h1 className="text-4xl font-bold text-slate-900 mb-2 font-sans tracking-tight">Conversize</h1>
        <p className="text-slate-500 mb-8 max-w-[280px] leading-relaxed">The invisible network. Fully encrypted. Zero compromise.</p>
        
        <div className="w-full space-y-3">
          <button 
            onClick={() => login('google')}
            disabled={loginLoading}
            className="w-full py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-3 active:scale-95 shadow-sm disabled:opacity-50"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" />
            Continue with Google
          </button>
          
          <div className="grid grid-cols-3 gap-3">
            <button 
              onClick={() => login('apple')}
              disabled={loginLoading}
              className="py-4 bg-black text-white rounded-2xl flex items-center justify-center hover:bg-zinc-800 transition-all active:scale-95 disabled:opacity-50"
              title="Apple"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.057 10.153c-.022-2.126 1.733-3.146 1.812-3.195-1.002-1.464-2.56-1.664-3.111-1.684-1.317-.134-2.571.776-3.239.776-.669 0-1.705-.762-2.82-.74-1.467.022-2.818.854-3.573 2.166-1.523 2.656-.388 6.592 1.1 8.736.726 1.05 1.59 2.227 2.727 2.185 1.092-.043 1.503-.706 2.822-.706 1.318 0 1.688.706 2.836.685 1.17-.022 1.933-1.066 2.654-2.113.834-1.22 1.178-2.399 1.197-2.46-.025-.011-2.298-.881-2.325-3.504M14.945 7.151c.588-.713.987-1.703.878-2.691-.849.034-1.877.565-2.485 1.275-.544.631-.544 1.62-.916.425.61.052 1.593-.538 2.223-1.275z"/></svg>
            </button>
            <button 
              onClick={() => login('microsoft')}
              disabled={loginLoading}
              className="py-4 bg-[#2F2F2F] text-white rounded-2xl flex items-center justify-center hover:bg-[#3F3F3F] transition-all active:scale-95 disabled:opacity-50"
              title="Microsoft"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 23 23"><path fill="#f3f3f3" d="M0 0h11v11H0z"/><path fill="#f3f3f3" d="M12 0h11v11H12z"/><path fill="#f3f3f3" d="M0 12h11v11H0z"/><path fill="#f3f3f3" d="M12 12h11v11H12z"/></svg>
            </button>
            <button 
              onClick={() => login('facebook')}
              disabled={loginLoading}
              className="py-4 bg-[#1877F2] text-white rounded-2xl flex items-center justify-center hover:bg-[#0C63D1] transition-all active:scale-95 disabled:opacity-50"
              title="Facebook"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
            </button>
          </div>
        </div>
        <p className="mt-8 text-[9px] text-slate-400 uppercase tracking-widest font-bold flex items-center gap-2">
            <Lock size={10} /> AES-256 GCM + ECDH
        </p>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-full flex bg-slate-50 font-sans overflow-hidden">
      <NavRail view={view} setView={setView} />
      <Sidebar onSelectChat={setActiveChat} activeChatId={activeChat?.id} view={view} />
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50">
        {view === 'settings' ? <SettingsView /> : activeChat ? (
          <MessageView chat={activeChat} />
        ) : view === 'discovery' ? (
           <div className="flex-1 flex flex-col justify-center items-center text-slate-300 p-8 bg-white border-l border-slate-200">
            <Globe className="mb-6 opacity-10" size={120} />
            <h2 className="text-slate-900 font-bold text-xl">Conversize Discovery</h2>
            <p className="text-sm text-slate-400 max-w-xs text-center mt-2 leading-relaxed font-medium">Select a community from the sidebar to explore.</p>
           </div>
        ) : (
          <div className="flex-1 flex flex-col justify-center items-center text-slate-300 p-8 bg-white border-l border-slate-200">
            <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-8 relative shadow-sm">
                <motion.div animate={{ rotate: -360 }} transition={{ repeat: Infinity, duration: 15, ease: 'linear' }} className="absolute inset-0 border-2 border-dotted border-slate-100 rounded-full"></motion.div>
               <MessageCircle size={40} className="text-slate-200" />
            </div>
            <h2 className="text-slate-900 font-bold text-xl mb-2">Initialize Conversation</h2>
            <p className="text-sm text-slate-400 max-w-xs text-center leading-relaxed font-medium">Your node is currently listening. Select a contact or start a new tunnel from the rail to begin.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <Toaster position="top-center" richColors closeButton />
    </AuthProvider>
  );
}

