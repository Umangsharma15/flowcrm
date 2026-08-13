import React, { useState, useEffect } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { BarChart3, TrendingUp, Users, CheckSquare } from 'lucide-react';
import API from '../api';

const COLORS = ['#A855F7', '#06B6D4', '#EC4899', '#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const res = await API.get('/api/analytics/dashboard');
      setData(res.data);
    } catch (err) {
      console.error("Failed to load analytics details", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    
    const handleCommand = () => {
      fetchAnalytics();
    };
    window.addEventListener('flowcrm-ai-command', handleCommand);
    window.addEventListener('flowcrm-ai-command-success', handleCommand);
    return () => {
      window.removeEventListener('flowcrm-ai-command', handleCommand);
      window.removeEventListener('flowcrm-ai-command-success', handleCommand);
    };
  }, []);

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center pt-24">
        <div className="h-10 w-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  const { metrics, pipeline, task_priority, team_productivity, monthly_sales } = data || {};

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100 tracking-wide font-semibold flex items-center gap-2">
          <BarChart3 className="text-purple-400" />
          Analytics Engine
        </h2>
        <p className="text-xs text-slate-500 font-semibold mt-1">Deep analysis of customer acquisitions and sales productivity</p>
      </div>

      {/* Grid of details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sales Performance Area Chart */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-bold text-slate-200">Sales Valuation over Time</h3>
            <span className="text-[10px] text-emerald-400 font-extrabold uppercase bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded flex items-center gap-1">
              <TrendingUp size={10} /> +12% Growth
            </span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly_sales}>
                <defs>
                  <linearGradient id="purpleGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#A855F7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#475569" fontSize={11} />
                <YAxis stroke="#475569" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc', borderRadius: '12px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="sales" stroke="#A855F7" strokeWidth={3} fillOpacity={1} fill="url(#purpleGlow)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Priority Breakdown */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <h3 className="text-sm font-bold text-slate-200 mb-4">Milestone Priority Share</h3>
          <div className="h-48 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={task_priority}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="count"
                >
                  {task_priority?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-extrabold text-slate-100">{metrics?.total_tasks}</span>
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Total Tasks</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-6 text-center text-xs border-t border-slate-900 pt-4">
            {task_priority?.map((entry, index) => (
              <div key={entry.priority}>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{entry.priority}</p>
                <p className="text-base font-extrabold text-slate-200 mt-1" style={{ color: COLORS[index % COLORS.length] }}>
                  {entry.count}
                </p>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Second row: Leads Acquisition Funnel & Team Productivity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Pipeline conversion stages */}
        <div className="glass-panel p-6 rounded-2xl">
          <h3 className="text-sm font-bold text-slate-200 mb-6">Leads Conversion Stages</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="stage" stroke="#475569" fontSize={11} />
                <YAxis stroke="#475569" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc', borderRadius: '12px', fontSize: '11px' }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={40}>
                  {pipeline?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Team Completion stats */}
        <div className="glass-panel p-6 rounded-2xl">
          <h3 className="text-sm font-bold text-slate-200 mb-6">Employee Resolution Volume</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={team_productivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="employee_name" stroke="#475569" fontSize={11} />
                <YAxis stroke="#475569" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc', borderRadius: '12px', fontSize: '11px' }} />
                <Bar dataKey="completed_count" fill="#EC4899" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Analytics;
