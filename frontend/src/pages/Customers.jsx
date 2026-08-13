import React, { useState, useEffect } from 'react';
import { 
  Users, Building, Phone, Mail, Award, Clock, Plus, 
  Trash2, X, Activity, User, Briefcase, Sparkles 
} from 'lucide-react';
import API from '../api';
import { useAuth } from '../context/AuthContext';

const STAGES = ["New", "Contacted", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [view, setView] = useState('kanban'); // 'kanban' or 'table'
  const [loading, setLoading] = useState(true);
  
  // Drawer & Form states
  const [selectedCust, setSelectedCust] = useState(null);
  const [activities, setActivities] = useState([]);
  const [newActivityContent, setNewActivityContent] = useState('');
  const [newActivityType, setNewActivityType] = useState('note');
  
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [industry, setIndustry] = useState('');
  const [status, setStatus] = useState('New');
  
  const { isManager, isAdmin } = useAuth();

  const fetchCustomers = async () => {
    try {
      const res = await API.get('/api/customers');
      setCustomers(res.data);
    } catch (err) {
      console.error("Error fetching customers", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await API.get('/api/auth/employees');
      setEmployees(res.data);
    } catch (err) {
      console.error("Error fetching employee roster", err);
    }
  };

  useEffect(() => {
    fetchCustomers();
    fetchEmployees();

    // Hook up refetch trigger events
    const handleCommand = () => {
      fetchCustomers();
    };
    window.addEventListener('flowcrm-ai-command', handleCommand);
    window.addEventListener('flowcrm-ai-command-success', handleCommand);
    return () => {
      window.removeEventListener('flowcrm-ai-command', handleCommand);
      window.removeEventListener('flowcrm-ai-command-success', handleCommand);
    };
  }, []);

  const handleDragStart = (e, customerId) => {
    e.dataTransfer.setData("text/plain", customerId);
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    const customerId = e.dataTransfer.getData("text/plain");
    if (!customerId) return;

    // Optimistically update status locally
    setCustomers(prev => 
      prev.map(c => c.id === customerId ? { ...c, status: targetStatus } : c)
    );

    try {
      await API.put(`/api/customers/${customerId}`, { status: targetStatus });
      fetchCustomers(); // pull clean state
      if (selectedCust?.id === customerId) {
        // Refresh details drawer if open
        fetchActivities(customerId);
      }
    } catch (err) {
      console.error("Failed to update status on drag drop", err);
      fetchCustomers(); // restore clean state
    }
  };

  const fetchActivities = async (customerId) => {
    try {
      const res = await API.get(`/api/customers/${customerId}/activities`);
      setActivities(res.data);
    } catch (err) {
      console.error("Error fetching activities", err);
    }
  };

  const handleSelectCustomer = (customer) => {
    setSelectedCust(customer);
    fetchActivities(customer.id);
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!newActivityContent.trim()) return;

    try {
      await API.post(`/api/customers/${selectedCust.id}/activities`, {
        type: newActivityType,
        content: newActivityContent
      });
      setNewActivityContent('');
      fetchActivities(selectedCust.id);
    } catch (err) {
      console.error("Failed to append activity", err);
    }
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      await API.post('/api/customers', {
        name, company, email, phone, industry, status
      });
      setName('');
      setCompany('');
      setEmail('');
      setPhone('');
      setIndustry('');
      setStatus('New');
      setCreateOpen(false);
      fetchCustomers();
    } catch (err) {
      console.error("Failed to create customer record", err);
    }
  };

  const handleDeleteCustomer = async (customerId) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) return;
    try {
      await API.delete(`/api/customers/${customerId}`);
      setSelectedCust(null);
      fetchCustomers();
    } catch (err) {
      console.error("Delete customer failed", err);
    }
  };

  const handleAssignEmployee = async (customerId, empId) => {
    try {
      await API.put(`/api/customers/${customerId}`, { assigned_employee_id: empId || null });
      fetchCustomers();
      if (selectedCust && selectedCust.id === customerId) {
        setSelectedCust(prev => ({ ...prev, assigned_employee_id: empId }));
        fetchActivities(customerId);
      }
    } catch (err) {
      console.error("Failed to update assignee", err);
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center pt-24">
        <div className="h-10 w-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  // Get name of employee
  const getEmployeeName = (id) => {
    return employees.find(e => e.id === id)?.name || "Unassigned";
  };

  return (
    <div className="space-y-6 animate-fade-in relative min-h-screen pb-16">
      
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 tracking-wide">Customer Portfolio</h2>
          <p className="text-xs text-slate-500 font-semibold mt-1">Manage leads, status pipelines, and communications</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-slate-900 border border-slate-800 p-1.5 rounded-xl flex gap-1 text-xs">
            <button 
              onClick={() => setView('kanban')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                view === 'kanban' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Pipeline Board
            </button>
            <button 
              onClick={() => setView('table')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                view === 'table' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              List View
            </button>
          </div>
          {isManager() && (
            <button 
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-purple-500/25 transition-all"
            >
              <Plus size={16} />
              Add Customer
            </button>
          )}
        </div>
      </div>

      {/* Main Kanban pipeline layout */}
      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-4 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const stageCustomers = customers.filter(c => c.status === stage);
            return (
              <div 
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, stage)}
                className="kanban-col bg-slate-950/40 border border-slate-900/60 rounded-2xl p-3 flex flex-col min-w-[200px]"
              >
                {/* Column header */}
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">{stage}</span>
                  <span className="text-[10px] bg-slate-900 text-slate-500 font-bold px-1.5 py-0.5 rounded-md border border-slate-800">
                    {stageCustomers.length}
                  </span>
                </div>
                
                {/* Scrollable list inside column */}
                <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                  {stageCustomers.map((cust) => (
                    <div
                      key={cust.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, cust.id)}
                      onClick={() => handleSelectCustomer(cust)}
                      className="bg-slate-900/60 border border-slate-850 hover:border-slate-700/80 p-4 rounded-xl cursor-grab active:cursor-grabbing hover:bg-slate-900 transition-all duration-200 group"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <h5 className="text-xs font-bold text-slate-200 group-hover:text-purple-400 truncate transition-colors">
                          {cust.name}
                        </h5>
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                          cust.lead_score >= 80 
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {cust.lead_score}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium truncate mt-1 flex items-center gap-1">
                        <Building size={10} />
                        {cust.company}
                      </p>
                      
                      <div className="mt-4 flex items-center justify-between border-t border-slate-900/60 pt-2.5">
                        <div className="flex items-center gap-1.5">
                          <div className="h-5 w-5 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center text-[9px] font-bold">
                            {getEmployeeName(cust.assigned_employee_id).charAt(0).toUpperCase()}
                          </div>
                          <span className="text-[9px] text-slate-500 truncate max-w-[80px]">
                            {getEmployeeName(cust.assigned_employee_id).split(' ')[0]}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {stageCustomers.length === 0 && (
                    <div className="border border-dashed border-slate-900 rounded-xl h-24 flex items-center justify-center text-[10px] text-slate-700 font-semibold uppercase tracking-wider">
                      Drop here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table view */
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-900 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="px-6 py-4">Customer Name</th>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Industry</th>
                  <th className="px-6 py-4">Lead Status</th>
                  <th className="px-6 py-4 text-center">Score</th>
                  <th className="px-6 py-4">Assigned Agent</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/60 text-xs">
                {customers.map((cust) => (
                  <tr 
                    key={cust.id} 
                    onClick={() => handleSelectCustomer(cust)}
                    className="hover:bg-slate-900/40 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 font-bold text-slate-200">{cust.name}</td>
                    <td className="px-6 py-4 text-slate-400 font-medium">{cust.company}</td>
                    <td className="px-6 py-4 text-slate-500">{cust.industry || 'None'}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 bg-slate-900 text-slate-300 rounded border border-slate-800 text-[10px] font-bold">
                        {cust.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        cust.lead_score >= 80 ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-950 text-slate-500'
                      }`}>
                        {cust.lead_score}/100
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400">{getEmployeeName(cust.assigned_employee_id)}</td>
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      {isAdmin() && (
                        <button 
                          onClick={() => handleDeleteCustomer(cust.id)}
                          className="text-slate-600 hover:text-rose-400 p-1 hover:bg-rose-500/10 rounded transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sliding Details Drawer */}
      {selectedCust && (
        <div className="fixed inset-y-0 right-0 w-[500px] bg-slate-950 border-l border-slate-900 shadow-2xl z-40 flex flex-col animate-slide-in">
          {/* Drawer Header */}
          <div className="p-6 border-b border-slate-900 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-200">{selectedCust.name}</h3>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">{selectedCust.company}</p>
            </div>
            <div className="flex items-center gap-3">
              {isAdmin() && (
                <button
                  onClick={() => handleDeleteCustomer(selectedCust.id)}
                  className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                  title="Delete Customer"
                >
                  <Trash2 size={16} />
                </button>
              )}
              <button 
                onClick={() => setSelectedCust(null)}
                className="text-slate-500 hover:text-slate-200 p-1.5 hover:bg-slate-900 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Drawer Body - Scrollable */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            
            {/* Contact details */}
            <div className="space-y-3 bg-slate-900/30 p-4 border border-slate-900 rounded-xl">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Details</h4>
              
              <div className="grid grid-cols-2 gap-4 text-[11px] leading-relaxed">
                <div className="space-y-2">
                  <p className="flex items-center gap-2 text-slate-400">
                    <Mail size={12} className="text-purple-400" />
                    <span className="text-slate-300 truncate">{selectedCust.email || "No Email"}</span>
                  </p>
                  <p className="flex items-center gap-2 text-slate-400">
                    <Phone size={12} className="text-purple-400" />
                    <span className="text-slate-300">{selectedCust.phone || "No Phone"}</span>
                  </p>
                </div>
                
                <div className="space-y-2">
                  <p className="flex items-center gap-2 text-slate-400">
                    <Briefcase size={12} className="text-purple-400" />
                    <span className="text-slate-300 capitalize">{selectedCust.industry || "General"}</span>
                  </p>
                  <p className="flex items-center gap-2 text-slate-400">
                    <Clock size={12} className="text-purple-400" />
                    <span className="text-slate-300">Status: {selectedCust.status}</span>
                  </p>
                </div>
              </div>

              {/* Communication Action Triggers */}
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-900/80">
                <button
                  onClick={async () => {
                    const phone = selectedCust.phone || '9876543210';
                    window.open(`tel:${phone}`);
                    try {
                      await API.post('/api/communications/call', {
                        customer_id: selectedCust.id,
                        phone_number: phone,
                        note: `Direct phone call dispatched from customer drawer`
                      });
                      fetchActivities(selectedCust.id);
                    } catch (e) { console.error(e); }
                  }}
                  className="py-2 bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white border border-purple-500/20 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <Phone size={12} />
                  Direct Call (tel:)
                </button>

                <button
                  onClick={async () => {
                    const email = selectedCust.email || 'contact@client.com';
                    const subject = prompt("Enter email subject:", `Follow up with ${selectedCust.company}`);
                    if (!subject) return;
                    const body = prompt("Enter email message:", `Hi ${selectedCust.name}, we would like to discuss our CRM expansion.`);
                    if (!body) return;
                    try {
                      await API.post('/api/communications/email', {
                        customer_id: selectedCust.id,
                        recipient_email: email,
                        subject: subject,
                        body: body
                      });
                      fetchActivities(selectedCust.id);
                    } catch (e) { console.error(e); }
                  }}
                  className="py-2 bg-cyan-600/10 hover:bg-cyan-600 text-cyan-400 hover:text-white border border-cyan-500/20 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <Mail size={12} />
                  Send Email (SMTP)
                </button>
              </div>

              {/* Assignment Select */}
              <div className="border-t border-slate-900/60 pt-4 mt-3 flex items-center justify-between">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  Assigned Employee
                </label>
                <select
                  value={selectedCust.assigned_employee_id || ''}
                  onChange={(e) => handleAssignEmployee(selectedCust.id, e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:border-purple-500"
                  disabled={!isManager()}
                >
                  <option value="">Unassigned</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>

            </div>

            {/* AI Lead Score explaining panel */}
            <div className="glass-panel p-4 rounded-xl border border-purple-500/20 bg-gradient-to-br from-slate-950 to-purple-950/20 relative">
              <div className="absolute top-4 right-4 text-purple-400">
                <Sparkles size={16} />
              </div>
              <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 mb-2">
                Explainable Lead Scoring
              </h4>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-extrabold text-purple-400">{selectedCust.lead_score}</span>
                <span className="text-[10px] text-slate-500 font-semibold">/ 100</span>
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ml-2 ${
                  selectedCust.lead_score >= 80 ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-800 text-slate-400'
                }`}>
                  {selectedCust.lead_score >= 80 ? '🔥 Hot Lead' : 'Standard'}
                </span>
              </div>
              
              <div className="mt-4 space-y-2 border-t border-slate-900 pt-3">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">AI Calculation Log</p>
                <div className="space-y-1.5">
                  {selectedCust.lead_score_reasons?.map((reason, idx) => (
                    <p key={idx} className="text-[10px] text-slate-400 flex items-center gap-1.5">
                      <span className="h-1 w-1 bg-purple-400 rounded-full" />
                      {reason}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            {/* Activities Timeline */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                <Activity size={14} className="text-purple-400" />
                Communication Logs
              </h4>

              {/* Add Activity Form */}
              <form onSubmit={handleAddActivity} className="space-y-2">
                <textarea
                  value={newActivityContent}
                  onChange={(e) => setNewActivityContent(e.target.value)}
                  placeholder="Record call details, emails, status notes..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-850 focus:border-purple-500 rounded-lg text-xs text-slate-200 placeholder-slate-650 h-16 focus:outline-none focus:ring-1 focus:ring-purple-500 resize-none"
                  required
                />
                <div className="flex justify-between items-center">
                  <div className="flex gap-2">
                    {['note', 'call', 'email'].map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setNewActivityType(type)}
                        className={`text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded transition-colors ${
                          newActivityType === type 
                            ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30' 
                            : 'bg-slate-900 text-slate-500 border border-transparent'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded text-[10px] font-bold transition-all"
                  >
                    Add Log
                  </button>
                </div>
              </form>

              {/* Activity Timeline List */}
              <div className="relative border-l border-slate-900 ml-3 pl-6 space-y-4">
                {activities.map((act) => (
                  <div key={act.id} className="relative">
                    {/* Circle icon */}
                    <div className="absolute -left-[31px] top-0.5 bg-slate-950 p-1 border border-slate-800 rounded-full text-slate-500">
                      <Clock size={10} className="text-purple-400" />
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-300">{act.user_name}</span>
                        <span className="text-[9px] text-slate-500">{act.timestamp?.replace('T', ' ').substring(0, 16)}</span>
                        <span className="text-[8px] uppercase font-bold px-1 rounded bg-slate-900 border border-slate-850 text-slate-400">
                          {act.type}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed mt-1">{act.content}</p>
                    </div>
                  </div>
                ))}
                {activities.length === 0 && (
                  <p className="text-[10px] text-slate-600 py-4 font-semibold text-center">No activities recorded yet.</p>
                )}
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Create Customer Dialog Box */}
      {createOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel rounded-2xl p-6 border border-slate-850 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-sm text-slate-200">Record New Customer</h3>
              <button 
                onClick={() => setCreateOpen(false)}
                className="text-slate-500 hover:text-slate-200 p-1 hover:bg-slate-900 rounded transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleCreateCustomer} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Contact Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Company</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Wipro"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahul@wipro.com"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Industry</label>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="Technology"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Initial Pipeline Stage</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-200 focus:outline-none"
                >
                  {STAGES.map(stage => (
                    <option key={stage} value={stage}>{stage}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold rounded-xl text-xs shadow-md mt-4 transition-all"
              >
                Create Customer File
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Customers;
