import React, { useState, useRef, useEffect } from 'react';
import { X, Sparkles, Send, Bot, User, FileDown } from 'lucide-react';
import API from '../api';

const Chatbot = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState([
    { 
      sender: 'ai', 
      text: 'Hello! I am your FlowCRM AI. I can route tasks, update leads, compile metrics, or generate spreadsheets. How can I help you today?' 
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Sync with global header AI events
  useEffect(() => {
    const handleAICommand = (e) => {
      const data = e.detail;
      // Add the user query (we don't have it here directly, but we can display the action)
      setMessages(prev => [
        ...prev,
        { sender: 'ai', text: data.response, action: data.action_details }
      ]);
    };

    window.addEventListener('flowcrm-ai-command', handleAICommand);
    return () => window.removeEventListener('flowcrm-ai-command', handleAICommand);
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input;
    setMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setInput('');
    setLoading(true);

    try {
      const res = await API.post('/api/ai/chat', { message: userText });
      
      // Dispatch update to other views in case it performed a DB change
      window.dispatchEvent(new CustomEvent('flowcrm-ai-command-success'));
      
      setMessages(prev => [
        ...prev, 
        { 
          sender: 'ai', 
          text: res.data.response,
          action: res.data.action_details
        }
      ]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [
        ...prev, 
        { sender: 'ai', text: 'Sorry, I couldn\'t process that. Make sure the backend server is reachable.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Simple parser to extract and format markdown links
  const renderMessageText = (text) => {
    // E.g. [Download Report](/api/reports/download/customers.xlsx)
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
      const start = match.index;
      if (start > lastIndex) {
        parts.push(text.substring(lastIndex, start));
      }
      const label = match[1];
      const url = match[2];
      
      // Build download link using base API URL
      const baseUrl = API.defaults.baseURL || '';
      const downloadUrl = url.startsWith('/') ? `${baseUrl}${url}` : url;
      
      parts.push(
        <a 
          key={start}
          href={downloadUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-purple-500/20 transition-all duration-200 mt-2"
        >
          <FileDown size={12} />
          {label}
        </a>
      );
      lastIndex = linkRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-[420px] bg-slate-950/95 border-l border-slate-900 shadow-2xl z-50 flex flex-col backdrop-blur-xl animate-slide-in">
      
      {/* Header */}
      <div className="p-5 border-b border-slate-900 flex items-center justify-between bg-slate-950">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-tr from-purple-500 to-pink-500 p-1.5 rounded-lg text-white">
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-100">AI Operations Control</h3>
            <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              CRM Agent Online
            </span>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="text-slate-500 hover:text-slate-200 p-1.5 hover:bg-slate-900 rounded-lg transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      {/* Messages list */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg, index) => {
          const isAI = msg.sender === 'ai';
          return (
            <div key={index} className={`flex gap-3 ${isAI ? 'justify-start' : 'justify-end'}`}>
              {isAI && (
                <div className="h-8 w-8 rounded-lg bg-purple-600/10 border border-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                  <Bot size={16} />
                </div>
              )}
              <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                isAI 
                  ? 'bg-slate-900/80 border border-slate-800 text-slate-300' 
                  : 'bg-gradient-to-tr from-purple-600 to-pink-600 text-white font-medium shadow-lg shadow-purple-500/10'
              }`}>
                <div>{renderMessageText(msg.text)}</div>
              </div>
              {!isAI && (
                <div className="h-8 w-8 rounded-lg bg-pink-600/10 border border-pink-500/20 text-pink-400 flex items-center justify-center shrink-0">
                  <User size={16} />
                </div>
              )}
            </div>
          );
        })}
        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="h-8 w-8 rounded-lg bg-purple-600/10 border border-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 animate-pulse">
              <Bot size={16} />
            </div>
            <div className="bg-slate-900/80 border border-slate-800 text-slate-400 rounded-2xl px-4 py-3 text-xs flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 bg-slate-500 rounded-full animate-bounce" />
              <span className="h-1.5 w-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:0.2s]" />
              <span className="h-1.5 w-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Suggested Pills */}
      <div className="px-5 py-2 border-t border-slate-900/50 bg-slate-950/40 flex flex-wrap gap-2">
        <button 
          onClick={() => setInput("Show overdue tasks")}
          className="text-[10px] px-2.5 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-400 rounded-full transition-all"
        >
          🔍 Overdue Tasks
        </button>
        <button 
          onClick={() => setInput("Export sales report to Excel")}
          className="text-[10px] px-2.5 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-400 rounded-full transition-all"
        >
          📊 Export Sales
        </button>
        <button 
          onClick={() => setInput("Create task for Rahul to call Google tomorrow")}
          className="text-[10px] px-2.5 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-400 rounded-full transition-all"
        >
          ✏️ Add Task for Rahul
        </button>
      </div>

      {/* Input panel */}
      <form onSubmit={handleSend} className="p-4 border-t border-slate-900 bg-slate-950 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type an operations instruction..."
          className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-xl text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all duration-200"
          disabled={loading}
        />
        <button
          type="submit"
          className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-xl flex items-center justify-center transition-all duration-200 shadow-md shadow-purple-500/20"
          disabled={loading}
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
};

export default Chatbot;
