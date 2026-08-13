import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Terminal, ShieldAlert } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (userEmail, userPass) => {
    setEmail(userEmail);
    setPassword(userPass);
  };

  return (
    <div className="h-screen w-screen bg-darkBg flex items-center justify-center p-4 relative overflow-hidden">
      
      {/* Background radial glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/4 w-[300px] h-[300px] bg-cyan-500/5 rounded-full blur-[80px] pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-md glass-panel rounded-2xl p-8 shadow-2xl relative z-10 border border-slate-800">
        
        {/* Brand header */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-purple-600 p-3 rounded-xl text-white shadow-xl shadow-purple-500/30 mb-3 animate-pulse">
            <Terminal size={24} />
          </div>
          <h2 className="text-2xl font-bold tracking-wider bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
            FlowCRM Portal
          </h2>
          <p className="text-xs text-slate-500 font-medium tracking-wide mt-1">
            Sign in to start operations
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold flex items-center gap-2">
            <ShieldAlert size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2">
              Operator Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@flowcrm.com"
              className="w-full px-4 py-3 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-xl text-sm text-slate-200 placeholder-slate-600 transition-all focus:outline-none focus:ring-1 focus:ring-purple-500"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2">
              Access Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-xl text-sm text-slate-200 placeholder-slate-600 transition-all focus:outline-none focus:ring-1 focus:ring-purple-500"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-xl text-sm font-semibold transition-all duration-300 shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 mt-6"
            disabled={loading}
          >
            {loading ? (
              <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              "Log In Operator"
            )}
          </button>
        </form>

        {/* Demo Credentials Picker */}
        <div className="mt-8 pt-6 border-t border-slate-900">
          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-3 text-center">
            Or Quick Connect (Demo Accounts)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => fillCredentials('admin@flowcrm.com', 'admin123')}
              className="text-[10px] py-2 px-1 bg-slate-900/60 hover:bg-slate-900 border border-slate-800/80 rounded-lg text-slate-400 hover:text-purple-400 text-center font-medium transition-colors"
            >
              👑 Admin
            </button>
            <button
              onClick={() => fillCredentials('manager@flowcrm.com', 'manager123')}
              className="text-[10px] py-2 px-1 bg-slate-900/60 hover:bg-slate-900 border border-slate-800/80 rounded-lg text-slate-400 hover:text-purple-400 text-center font-medium transition-colors"
            >
              👔 Manager
            </button>
            <button
              onClick={() => fillCredentials('rahul@flowcrm.com', 'rahul123')}
              className="text-[10px] py-2 px-1 bg-slate-900/60 hover:bg-slate-900 border border-slate-800/80 rounded-lg text-slate-400 hover:text-purple-400 text-center font-medium transition-colors"
            >
              🏃 Employee
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;
