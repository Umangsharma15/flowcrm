import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, Calendar, User, Briefcase, Plus, 
  Trash2, X, AlertCircle, CheckCircle2, Circle
} from 'lucide-react';
import API from '../api';
import { useAuth } from '../context/AuthContext';

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filter, setFilter] = useState('all'); // all, pending, in_progress, completed, overdue
  const [loading, setLoading] = useState(true);

  // Dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignedToId, setAssignedToId] = useState('');
  const [customerId, setCustomerId] = useState('');

  const { isManager, user } = useAuth();

  const fetchTasks = async () => {
    try {
      const res = await API.get('/api/tasks');
      setTasks(res.data);
    } catch (err) {
      console.error("Error fetching tasks", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const res = await API.get('/api/customers');
      setCustomers(res.data);
    } catch (err) {
      console.error("Error fetching customers", err);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await API.get('/api/auth/employees');
      setEmployees(res.data);
    } catch (err) {
      console.error("Error fetching employees", err);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchCustomers();
    fetchEmployees();

    // Hook up refetch trigger events
    const handleCommand = () => {
      fetchTasks();
    };
    window.addEventListener('flowcrm-ai-command', handleCommand);
    window.addEventListener('flowcrm-ai-command-success', handleCommand);
    return () => {
      window.removeEventListener('flowcrm-ai-command', handleCommand);
      window.removeEventListener('flowcrm-ai-command-success', handleCommand);
    };
  }, []);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      // Find names from dropdowns to feed API (which resolves them)
      const emp = employees.find(e => e.id === assignedToId);
      const cust = customers.find(c => c.id === customerId);

      await API.post('/api/tasks', {
        title,
        description,
        priority,
        due_date: dueDate || null,
        assigned_to_id: emp ? emp.email : null, // Backend handles lookup via email or name
        customer_id: cust ? cust.name : null // Backend handles lookup via name
      });

      // Reset
      setTitle('');
      setDescription('');
      setPriority('medium');
      setDueDate('');
      setAssignedToId('');
      setCustomerId('');
      setCreateOpen(false);
      fetchTasks();
    } catch (err) {
      console.error("Failed to create task", err);
    }
  };

  const handleToggleComplete = async (taskId, currentStatus) => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    
    // Optimistic UI update
    setTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t)
    );

    try {
      await API.put(`/api/tasks/${taskId}`, { status: newStatus });
      fetchTasks();
    } catch (err) {
      console.error("Failed to update task status", err);
      fetchTasks();
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await API.delete(`/api/tasks/${taskId}`);
      fetchTasks();
    } catch (err) {
      console.error("Failed to delete task", err);
    }
  };

  // Helper resolvers
  const getEmployeeName = (id) => {
    return employees.find(e => e.id === id)?.name || "Unassigned";
  };

  const getCustomerName = (id) => {
    return customers.find(c => c.id === id)?.name || "None";
  };

  const isOverdue = (dateStr, status) => {
    if (status === 'completed' || !dateStr) return false;
    const today = new Date().toISOString().split('T')[0];
    return dateStr < today;
  };

  // Filtering list
  const filteredTasks = tasks.filter(t => {
    if (filter === 'pending') return t.status === 'pending';
    if (filter === 'in_progress') return t.status === 'in_progress';
    if (filter === 'completed') return t.status === 'completed';
    if (filter === 'overdue') return isOverdue(t.due_date, t.status);
    return true; // all
  });

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center pt-24">
        <div className="h-10 w-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in relative min-h-screen pb-16">
      
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 tracking-wide">Tasks Console</h2>
          <p className="text-xs text-slate-500 font-semibold mt-1">Assign, monitor, and resolve customer milestones</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Quick Filters */}
          <div className="bg-slate-900 border border-slate-800 p-1.5 rounded-xl flex gap-1 text-xs">
            {['all', 'pending', 'in_progress', 'completed', 'overdue'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg font-medium capitalize transition-all ${
                  filter === f ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-350'
                }`}
              >
                {f.replace('_', ' ')}
              </button>
            ))}
          </div>

          {isManager() && (
            <button 
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-purple-500/25 transition-all"
            >
              <Plus size={16} />
              Add Task
            </button>
          )}
        </div>
      </div>

      {/* Tasks Grid List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredTasks.map((t) => {
          const overdue = isOverdue(t.due_date, t.status);
          return (
            <div 
              key={t.id} 
              className={`glass-panel p-5 rounded-2xl border flex items-center justify-between transition-all duration-300 hover:border-slate-700/80 ${
                t.status === 'completed' 
                  ? 'border-slate-900 opacity-60 bg-slate-950/20' 
                  : overdue 
                  ? 'border-rose-500/20 bg-rose-950/5' 
                  : 'border-slate-900'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                {/* Complete Toggle Circle Checkbox */}
                <button 
                  onClick={() => handleToggleComplete(t.id, t.status)}
                  className={`p-1 rounded-full transition-colors ${
                    t.status === 'completed' 
                      ? 'text-emerald-400 hover:text-slate-400' 
                      : 'text-slate-600 hover:text-purple-400'
                  }`}
                >
                  {t.status === 'completed' ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                </button>

                <div className="min-w-0">
                  <h4 className={`text-sm font-bold truncate ${
                    t.status === 'completed' ? 'line-through text-slate-500' : 'text-slate-200'
                  }`}>
                    {t.title}
                  </h4>
                  {t.description && (
                    <p className="text-[11px] text-slate-500 truncate mt-1 max-w-xl">{t.description}</p>
                  )}
                  
                  {/* Context Badges */}
                  <div className="flex flex-wrap gap-2.5 mt-3 text-[10px] font-semibold">
                    <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-extrabold ${
                      t.priority === 'high' 
                        ? 'bg-rose-500/10 text-rose-400' 
                        : t.priority === 'medium'
                        ? 'bg-amber-500/10 text-amber-400'
                        : 'bg-emerald-500/10 text-emerald-400'
                    }`}>
                      {t.priority}
                    </span>
                    
                    {t.customer_id && (
                      <span className="flex items-center gap-1 text-slate-500 bg-slate-900/60 border border-slate-850 px-2 py-0.5 rounded">
                        <Briefcase size={10} className="text-purple-400" />
                        {getCustomerName(t.customer_id)}
                      </span>
                    )}

                    <span className="flex items-center gap-1 text-slate-500 bg-slate-900/60 border border-slate-850 px-2 py-0.5 rounded">
                      <User size={10} className="text-purple-400" />
                      {getEmployeeName(t.assigned_to_id)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 shrink-0">
                {/* Due date and status info */}
                <div className="text-right">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Due Date</p>
                  <p className={`text-xs font-semibold mt-1 flex items-center gap-1.5 justify-end ${
                    overdue ? 'text-rose-400' : t.status === 'completed' ? 'text-slate-500' : 'text-slate-300'
                  }`}>
                    <Calendar size={12} />
                    {t.due_date || "None"}
                  </p>
                </div>

                {/* Operations delete button */}
                {isManager() && (
                  <button 
                    onClick={() => handleDeleteTask(t.id)}
                    className="p-2 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

            </div>
          );
        })}
        {filteredTasks.length === 0 && (
          <div className="glass-panel p-12 text-center text-xs text-slate-600 font-semibold uppercase tracking-wider rounded-2xl">
            No matching tasks found.
          </div>
        )}
      </div>

      {/* Create Task Dialog */}
      {createOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel rounded-2xl p-6 border border-slate-850 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-sm text-slate-200">Dispatch Task Command</h3>
              <button 
                onClick={() => setCreateOpen(false)}
                className="text-slate-500 hover:text-slate-200 p-1 hover:bg-slate-900 rounded transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Task Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Call Rahul to review proposal"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain milestone goals..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none h-16 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Link Customer</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="">None</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Assign Employee</label>
                  <select
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold rounded-xl text-xs shadow-md mt-4 transition-all"
              >
                Dispatch Task
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Tasks;
