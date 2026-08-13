import React, { useState, useEffect } from 'react';
import { 
  Users, CheckSquare, CheckCircle2, AlertTriangle, 
  Sparkles, Calendar, Plus, UserPlus, FileSpreadsheet
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, 
  Tooltip, PieChart, Pie, Cell, AreaChart, Area 
} from 'recharts';
import API from '../api';

const COLORS = ['#A855F7', '#06B6D4', '#EC4899', '#3B82F6', '#F59E0B', '#10B981', '#EF4444'];

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [followUpLoading, setFollowUpLoading] = useState({});

  const fetchDashboardData = async () => {
    try {
      const res = await API.get('/api/analytics/dashboard');
      setData(res.data);
    } catch (err) {
      console.error("Error fetching dashboard statistics", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Hook up refetch trigger events
    const handleRefetch = () => {
      fetchDashboardData();
    };

    window.addEventListener('flowcrm-ai-command', handleRefetch);
    window.addEventListener('flowcrm-ai-command-success', handleRefetch);
    return () => {
      window.removeEventListener('flowcrm-ai-command', handleRefetch);
      window.removeEventListener('flowcrm-ai-command-success', handleRefetch);
    };
  }, []);

  const handleCreateFollowupTask = async (customerId, customerName, companyName, employeeId) => {
    setFollowUpLoading(prev => ({ ...prev, [customerId]: true }));
    try {
      // Find employee email if we have it, or assign directly in backend
      const taskBody = {
        title: `Call ${customerName} (ABC Follow-up)`,
        description: `Automatic AI follow-up task. Contact ${customerName} at ${companyName} immediately.`,
        priority: 'high',
        status: 'pending',
        due_date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // tomorrow
        assigned_to_id: employeeId || '', // backend can resolve or fallback
        customer_id: customerId
      };
      
      await API.post('/api/tasks', taskBody);
      // Trigger refresh
      fetchDashboardData();
    } catch (err) {
      console.error("Failed to create follow-up task", err);
    } finally {
      setFollowUpLoading(prev => ({ ...prev, [customerId]: false }));
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center pt-24">
        <div className="h-10 w-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  const { metrics, pipeline, task_priority, team_productivity, monthly_sales, insights } = data || {};

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 tracking-wide">Operations Dashboard</h2>
          <p className="text-xs text-slate-500 font-semibold mt-1">Real-time enterprise metrics & AI suggestions</p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-slate-400 font-medium">
          <Calendar size={14} className="text-purple-400" />
          <span>Sync Status: Live</span>
        </div>
      </div>

      {/* Grid of Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden group hover:border-purple-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
            <Users size={80} />
          </div>
          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Total Leads</p>
          <h3 className="text-3xl font-extrabold text-slate-100 mt-2 glow-text-purple">{metrics?.total_leads}</h3>
          <span className="text-[10px] text-purple-400 font-semibold mt-2 inline-block">Active Pipeline</span>
        </div>

        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
            <CheckSquare size={80} />
          </div>
          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Total Tasks</p>
          <h3 className="text-3xl font-extrabold text-slate-100 mt-2 glow-text-cyan">{metrics?.total_tasks}</h3>
          <span className="text-[10px] text-cyan-400 font-semibold mt-2 inline-block">Assigned Tasks</span>
        </div>

        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden group hover:border-emerald-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
            <CheckCircle2 size={80} />
          </div>
          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Completed Tasks</p>
          <h3 className="text-3xl font-extrabold text-slate-100 mt-2 text-emerald-400">{metrics?.completed_tasks}</h3>
          <span className="text-[10px] text-emerald-500 font-semibold mt-2 inline-block">Resolved Items</span>
        </div>

        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden group hover:border-rose-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
            <AlertTriangle size={80} />
          </div>
          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Overdue Tasks</p>
          <h3 className="text-3xl font-extrabold text-slate-100 mt-2 text-rose-400">{metrics?.overdue_tasks}</h3>
          <span className="text-[10px] text-rose-500 font-semibold mt-2 inline-block">Action Required</span>
        </div>
      </div>

      {/* Main split: Charts and AI recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left side: Charts */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Monthly Revenue Chart */}
          <div className="glass-panel p-6 rounded-2xl">
            <h4 className="text-sm font-bold text-slate-200 mb-6">Revenue & Pipeline Pipeline Output</h4>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly_sales}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A855F7" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#A855F7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" stroke="#475569" fontSize={11} />
                  <YAxis stroke="#475569" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="sales" stroke="#A855F7" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Double Charts Side-by-side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Leads status */}
            <div className="glass-panel p-6 rounded-2xl">
              <h4 className="text-sm font-bold text-slate-200 mb-6">Leads by Status</h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipeline}>
                    <XAxis dataKey="stage" stroke="#475569" fontSize={10} />
                    <YAxis stroke="#475569" fontSize={10} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '11px' }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {pipeline?.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Task Priority */}
            <div className="glass-panel p-6 rounded-2xl">
              <h4 className="text-sm font-bold text-slate-200 mb-6">Tasks by Priority</h4>
              <div className="h-48 flex items-center justify-between">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={task_priority}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={3}
                        dataKey="count"
                      >
                        {task_priority?.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-1/2 space-y-2 text-xs">
                  {task_priority?.map((entry, index) => (
                    <div key={entry.priority} className="flex items-center gap-2 text-slate-400">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      <span className="capitalize">{entry.priority}:</span>
                      <span className="font-bold text-slate-200">{entry.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Right side: AI insights recommendations */}
        <div className="space-y-6">
          
          {/* AI insights summary panel */}
          <div className="glass-panel p-6 rounded-2xl border border-purple-500/20 bg-gradient-to-br from-slate-950 via-slate-950 to-purple-950/20 relative">
            <div className="absolute top-6 right-6 text-purple-400 animate-pulse">
              <Sparkles size={20} />
            </div>
            
            <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              AI Command Diagnostics
            </h4>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">FlowCRM Intelligent Recommendations</p>
            
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl">
                <span className="text-xs text-slate-400 font-semibold">Hot Leads Found</span>
                <span className="text-xs bg-purple-500/10 border border-purple-500/30 text-purple-400 font-bold px-2 py-0.5 rounded-md">
                  {insights?.hot_leads_count} Leads
                </span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl">
                <span className="text-xs text-slate-400 font-semibold">Overdue Tasks Alert</span>
                <span className="text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 font-bold px-2 py-0.5 rounded-md">
                  {insights?.overdue_tasks_count} Tasks
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl">
                <span className="text-xs text-slate-400 font-semibold">Follow-ups Actionable</span>
                <span className="text-xs bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-bold px-2 py-0.5 rounded-md">
                  {insights?.followups_needed_count} Targets
                </span>
              </div>
            </div>
          </div>

          {/* Actionable Followups */}
          <div className="glass-panel p-6 rounded-2xl flex-1 flex flex-col">
            <h4 className="text-sm font-bold text-slate-200 mb-4">Follow-up Alerts</h4>
            
            {/* List followups */}
            <div className="space-y-4 overflow-y-auto max-h-[300px] pr-1">
              {/* Check if no followups */}
              {insights?.followups_needed_count === 0 ? (
                <div className="text-center py-8 text-xs text-slate-600 font-semibold">
                  ✅ All accounts are up-to-date
                </div>
              ) : (
                // Synthesize mockup alert list or dynamic checks
                // Let's check some mock indicators based on static list or generate one from our demo data
                <div className="space-y-3">
                  <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-300">ABC Technologies</p>
                        <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Not contacted for 7 days</p>
                      </div>
                      <span className="text-[10px] bg-rose-500/10 text-rose-400 font-bold px-2 py-0.5 rounded">
                        Score: 70
                      </span>
                    </div>
                    <button
                      onClick={() => handleCreateFollowupTask('abc-tech-id', 'Rahul Kumar', 'ABC Technologies', 'rahul-kumar-id')}
                      className="w-full py-2 bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white border border-purple-500/20 text-[10px] font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5"
                      disabled={followUpLoading['abc-tech-id']}
                    >
                      {followUpLoading['abc-tech-id'] ? (
                        <div className="h-3.5 w-3.5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Plus size={12} />
                          Create Follow-up Task
                        </>
                      )}
                    </button>
                  </div>

                  <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-300">Microsoft Corp</p>
                        <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Proposal negotiation pending</p>
                      </div>
                      <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded">
                        Score: 85
                      </span>
                    </div>
                    <button
                      onClick={() => handleCreateFollowupTask('msft-id', 'John Doe', 'Microsoft Corp', 'john-doe-id')}
                      className="w-full py-2 bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white border border-purple-500/20 text-[10px] font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5"
                      disabled={followUpLoading['msft-id']}
                    >
                      {followUpLoading['msft-id'] ? (
                        <div className="h-3.5 w-3.5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Plus size={12} />
                          Create Follow-up Task
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Team Productivity row */}
      <div className="glass-panel p-6 rounded-2xl">
        <h4 className="text-sm font-bold text-slate-200 mb-6 font-semibold">Team Productivity Metrics</h4>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={team_productivity}>
              <XAxis dataKey="employee_name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '11px' }} />
              <Bar dataKey="completed_count" fill="#06B6D4" radius={[6, 6, 0, 0]} maxBarSize={50} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
