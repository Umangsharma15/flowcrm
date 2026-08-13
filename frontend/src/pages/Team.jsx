import React, { useState, useEffect } from 'react';
import { Shield, Plus, Mail, Users, UserPlus, X, ShieldCheck } from 'lucide-react';
import API from '../api';
import { useAuth } from '../context/AuthContext';

const Team = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Registration modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('employee');
  const [error, setError] = useState('');

  const { isAdmin } = useAuth();

  const fetchEmployees = async () => {
    try {
      const res = await API.get('/api/auth/employees');
      setEmployees(res.data);
    } catch (err) {
      console.error("Failed to load employee list", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleRegisterEmployee = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await API.post('/api/auth/register', {
        name,
        email,
        password,
        role
      });
      // Reset
      setName('');
      setEmail('');
      setPassword('');
      setRole('employee');
      setCreateOpen(false);
      fetchEmployees();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || "Registration failed. Check parameters.");
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center pt-24">
        <div className="h-10 w-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl relative min-h-screen pb-16">
      
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 tracking-wide font-semibold flex items-center gap-2">
            <Users className="text-purple-400" />
            Operator Directory
          </h2>
          <p className="text-xs text-slate-500 font-semibold mt-1">Manage personnel, user accounts, and credentials access limits</p>
        </div>
        <div>
          {isAdmin() && (
            <button 
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-purple-500/25 transition-all"
            >
              <UserPlus size={16} />
              Register Operator
            </button>
          )}
        </div>
      </div>

      {/* Grid of employees */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {employees.map((emp) => (
          <div key={emp.id} className="glass-panel p-6 rounded-2xl flex items-start gap-4 border border-slate-900">
            <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-purple-600 to-pink-600 text-white font-extrabold flex items-center justify-center text-sm shadow-md shrink-0">
              {emp.name.charAt(0).toUpperCase()}
            </div>
            
            <div className="space-y-2 min-w-0">
              <div>
                <h4 className="text-sm font-bold text-slate-200 truncate">{emp.name}</h4>
                <p className="text-[10px] text-slate-500 font-semibold truncate mt-0.5 flex items-center gap-1">
                  <Mail size={10} className="text-purple-400" />
                  {emp.email}
                </p>
              </div>
              
              <div className="pt-2 flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-extrabold flex items-center gap-1 ${
                  emp.role === 'admin' 
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                    : emp.role === 'manager'
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    : 'bg-slate-900 text-slate-400 border border-slate-800'
                }`}>
                  <Shield size={9} />
                  {emp.role}
                </span>
                
                <span className="text-[9px] text-slate-600 font-semibold">Active Session</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Register dialog box */}
      {createOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel rounded-2xl p-6 border border-slate-850 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-sm text-slate-200">Register New Operator</h3>
              <button 
                onClick={() => setCreateOpen(false)}
                className="text-slate-500 hover:text-slate-200 p-1 hover:bg-slate-900 rounded transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-450 text-[10px] font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleRegisterEmployee} className="space-y-4">
              <div>
                <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Contact Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Kumar"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahul@flowcrm.com"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Default Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Access Authorization Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                >
                  <option value="employee">Employee (Standard Access)</option>
                  <option value="manager">Manager (Read/Write Access)</option>
                  <option value="admin">Admin (Full Control)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold rounded-xl text-xs shadow-md mt-4 transition-all"
              >
                Register Operator
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Team;
