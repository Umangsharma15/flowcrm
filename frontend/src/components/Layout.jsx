import React, { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from './Sidebar';
import Header from './Header';
import Chatbot from './Chatbot';

const Layout = () => {
  const { user, loading } = useAuth();
  const [chatOpen, setChatOpen] = useState(false);

  if (loading) {
    return (
      <div className="h-screen w-screen bg-darkBg flex flex-col items-center justify-center gap-4">
        <div className="h-10 w-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
        <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase animate-pulse">
          Authenticating Operator...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-darkBg flex">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Panel Content */}
      <div className="flex-1 pl-64 flex flex-col min-h-screen">
        
        {/* Top Header */}
        <Header onOpenChat={() => setChatOpen(true)} />

        {/* Scrollable Content wrapper */}
        <main className="flex-1 pt-20 p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {/* Slide-out Operations Control Chatbot */}
      <Chatbot isOpen={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  );
};

export default Layout;
