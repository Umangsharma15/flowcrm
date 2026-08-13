import React, { useState } from 'react';
import { FileSpreadsheet, Download, FileText, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import API from '../api';

const Reports = () => {
  const [loadingType, setLoadingType] = useState(null);
  const [downloadLink, setDownloadLink] = useState(null);
  const [reportTitle, setReportTitle] = useState('');
  const [error, setError] = useState(null);

  const reportCards = [
    {
      type: 'customers',
      title: 'Customer Directory Report',
      description: 'Comprehensive directory of customer profiles, email contacts, phone lists, and pipeline stages.',
      icon: FileSpreadsheet,
      color: 'border-purple-500/20 text-purple-400 bg-purple-500/5'
    },
    {
      type: 'tasks',
      title: 'Task Directory Report',
      description: 'Granular list of operational tasks, assignments, status levels, priority markers, and completion records.',
      icon: FileText,
      color: 'border-cyan-500/20 text-cyan-400 bg-cyan-500/5'
    },
    {
      type: 'sales',
      title: 'Sales & Conversion Report',
      description: 'Aggregates sales stages, pipeline lead flow, closed won conversion metrics, and deals analysis.',
      icon: FileSpreadsheet,
      color: 'border-pink-500/20 text-pink-400 bg-pink-500/5'
    },
    {
      type: 'team_performance',
      title: 'Team Productivity Report',
      description: 'Calculates resolved tasks versus pending workload metrics for employee evaluation.',
      icon: FileText,
      color: 'border-blue-500/20 text-blue-400 bg-blue-500/5'
    }
  ];

  const handleGenerateReport = async (type, title) => {
    setLoadingType(type);
    setError(null);
    setDownloadLink(null);
    try {
      const res = await API.post('/api/reports/generate', { type });
      setReportTitle(title);
      const baseUrl = API.defaults.baseURL || '';
      setDownloadLink(`${baseUrl}${res.data.download_url}`);
    } catch (err) {
      console.error(err);
      setError('Failed to generate report spreadsheet. Check backend console logs.');
    } finally {
      setLoadingType(type);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100 tracking-wide font-semibold">Reports Center</h2>
        <p className="text-xs text-slate-500 font-semibold mt-1">Compile and download formatted Excel spreadsheets containing live database metrics</p>
      </div>

      {/* Message feedback */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-450 text-xs font-semibold flex items-center gap-2">
          <ShieldAlert size={14} />
          {error}
        </div>
      )}

      {downloadLink && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/65 to-slate-950 border border-emerald-500/30 flex items-center justify-between animate-bounce">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500/10 p-2.5 rounded-xl text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-200">Compilation Successful</h4>
              <p className="text-[10px] text-slate-500 font-medium mt-0.5">{reportTitle} is ready to export</p>
            </div>
          </div>
          <a
            href={downloadLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all duration-200"
          >
            <Download size={14} />
            Download Excel (.xlsx)
          </a>
        </div>
      )}

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reportCards.map((card) => {
          const Icon = card.icon;
          const isCompiling = loadingType === card.type;
          return (
            <div 
              key={card.type}
              className="glass-panel p-6 rounded-2xl flex flex-col justify-between hover:border-slate-800 transition-all duration-200"
            >
              <div className="space-y-4">
                <div className={`h-11 w-11 rounded-xl border flex items-center justify-center ${card.color}`}>
                  <Icon size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-200">{card.title}</h4>
                  <p className="text-xs text-slate-500 leading-relaxed mt-2 font-medium">{card.description}</p>
                </div>
              </div>
              
              <button
                onClick={() => handleGenerateReport(card.type, card.title)}
                className="w-full py-2.5 mt-6 bg-slate-900 hover:bg-slate-850 hover:text-white border border-slate-800 text-slate-400 font-bold rounded-xl text-xs transition-all duration-200 flex items-center justify-center gap-1.5"
                disabled={isCompiling}
              >
                {isCompiling ? (
                  <div className="h-4 w-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Sparkles size={12} className="text-purple-400" />
                    Compile Spreadsheet
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

    </div>
  );
};

export default Reports;
