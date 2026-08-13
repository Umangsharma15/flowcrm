import React, { useState } from 'react';
import { Search, Sparkles, Send, Bell } from 'lucide-react';
import API from '../api';

const Header = ({ onOpenChat }) => {
  const [command, setCommand] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!command.trim()) return;

    setLoading(true);
    setFeedback(null);
    try {
      const res = await API.post('/api/ai/chat', { message: command });
      
      // Dispatch global update event to trigger refetches in pages
      window.dispatchEvent(new CustomEvent('flowcrm-ai-command', { detail: res.data }));
      
      setFeedback({
        type: res.data.action_taken ? 'success' : 'info',
        text: res.data.response
      });

      // Clear input on success
      setCommand('');
      
      // Auto-hide feedback after 5 seconds
      setTimeout(() => setFeedback(null), 6000);
    } catch (err) {
      console.error(err);
      setFeedback({
        type: 'error',
        text: 'Command failed to execute. Ensure backend is running.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="h-20 bg-slate-950/60 border-b border-slate-900 flex items-center justify-between px-8 fixed top-0 right-0 left-64 z-10 backdrop-blur-md">
      
      {/* AI Command Center Box */}
      <form onSubmit={handleSubmit} className="flex-1 max-w-2xl relative group">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-purple-400 transition-colors">
          <Sparkles size={18} className="animate-pulse" />
        </div>
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="Ask FlowCRM anything... (e.g. 'Create task for Rahul' or 'Export sales report')"
          className="w-full pl-12 pr-12 py-3 bg-slate-900/50 hover:bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-xl text-slate-200 placeholder-slate-500 text-sm font-medium transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:shadow-[0_0_20px_rgba(168,85,247,0.1)]"
          disabled={loading}
        />
        <button
          type="submit"
          className="absolute inset-y-1.5 right-1.5 px-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-lg flex items-center justify-center transition-all duration-200"
          disabled={loading}
        >
          {loading ? (
            <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Send size={14} />
          )}
        </button>
      </form>

      {/* Action Notification Box & Assistant Toggle */}
      <div className="flex items-center gap-4">
        {/* Toast-style immediate notification inside header */}
        {feedback && (
          <div className={`text-xs px-4 py-2 rounded-lg border flex items-center gap-2 animate-bounce ${
            feedback.type === 'success' 
              ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-400' 
              : feedback.type === 'error'
              ? 'bg-rose-950/50 border-rose-500/30 text-rose-400'
              : 'bg-blue-950/50 border-blue-500/30 text-blue-400'
          }`}>
            <Sparkles size={12} />
            <span className="font-semibold truncate max-w-[250px]">{feedback.text}</span>
          </div>
        )}

        <button 
          onClick={onOpenChat}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600/10 to-cyan-600/10 border border-purple-500/30 hover:border-purple-500/60 rounded-xl text-purple-400 hover:text-purple-300 text-xs font-semibold tracking-wide transition-all duration-300 shadow-[0_0_15px_rgba(168,85,247,0.05)]"
        >
          <Sparkles size={14} className="animate-spin-slow" />
          AI Assistant
        </button>
      </div>
    </header>
  );
};

export default Header;
