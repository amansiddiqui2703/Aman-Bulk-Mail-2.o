
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, 
  AreaChart, Area, ComposedChart, Line, Legend
} from 'recharts';
import { 
  TrendingUp, Eye, Zap, RefreshCw, Download, Globe, Mail, Clock, Calendar, ArrowUpRight, Bell, EyeOff, Activity
} from 'lucide-react';
import { CampaignStats, Contact, EmailAccount } from '../types';

interface TrackerProps {
  campaigns: CampaignStats[];
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const Tracker: React.FC<TrackerProps> = ({ campaigns }) => {
  const [syncData, setSyncData] = useState<any>({ events: {} });
  const [isSyncing, setIsSyncing] = useState(false);

  const accounts: EmailAccount[] = useMemo(() => JSON.parse(localStorage.getItem('gm_accounts') || '[]'), []);
  const contacts: Contact[] = useMemo(() => JSON.parse(localStorage.getItem('gm_contacts') || '[]'), []);

  const syncStats = useCallback(async (silent = false) => {
    if (!silent) setIsSyncing(true);
    const combined: any = { events: {} };
    
    // 1. Fetch from Real Nodes
    for (const acc of accounts) {
      if (acc.relayUrl && acc.provider !== 'simulation') {
        try {
          const syncUrl = `${acc.relayUrl}${acc.relayUrl.includes('?') ? '&' : '?'}type=sync`;
          const res = await fetch(syncUrl);
          const data = await res.json();
          if (data.events) Object.assign(combined.events, data.events);
        } catch (e) {}
      }
    }

    // 2. Fetch from Simulation Storage
    const simStats = JSON.parse(localStorage.getItem('gm_sim_stats') || '{}');
    Object.assign(combined.events, simStats);

    setSyncData(combined);
    if (!silent) setIsSyncing(false);
  }, [accounts]);

  useEffect(() => {
    syncStats();
    const interval = setInterval(() => syncStats(true), 30000);
    return () => clearInterval(interval);
  }, [syncStats]);

  const totalOpens = Object.keys(syncData.events).length;
  const interactionLogs = useMemo(() => {
    const logs: any[] = [];
    Object.entries(syncData.events).forEach(([email, evts]: [any, any]) => {
      evts.forEach((e: any) => logs.push({ ...e, email }));
    });
    return logs.sort((a, b) => b.ts - a.ts);
  }, [syncData]);

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Market Intel</h2>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-2">Active Signal Monitor</p>
        </div>
        <button onClick={() => syncStats()} disabled={isSyncing} className="px-8 py-3.5 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-200 flex items-center gap-3">
          {isSyncing ? <RefreshCw size={14} className="animate-spin"/> : <RefreshCw size={14}/>}
          {isSyncing ? 'Syncing...' : 'Sync Data'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Nodes" value={accounts.length} color="indigo" icon={<Globe size={18}/>}/>
        <StatCard title="Opens" value={totalOpens} color="emerald" icon={<Eye size={18}/>}/>
        <StatCard title="Total Events" value={interactionLogs.length} color="amber" icon={<Zap size={18}/>}/>
        <StatCard title="Success %" value={contacts.length > 0 ? Math.round((totalOpens/contacts.length)*100)+'%' : '0%'} color="rose" icon={<TrendingUp size={18}/>}/>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 bg-white rounded-[32px] border border-slate-200 p-10 shadow-sm space-y-8">
           <div className="flex justify-between items-center">
             <h3 className="font-black text-slate-900 uppercase text-xs tracking-widest">Velocity Trend</h3>
             <Activity size={18} className="text-slate-300"/>
           </div>
           <div className="h-[300px] w-full">
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={interactionLogs.slice(0, 10).map((l, i) => ({ val: i, opens: i + 1 }))}>
                 <Area type="monotone" dataKey="opens" stroke="#4f46e5" strokeWidth={3} fill="#4f46e5" fillOpacity={0.05} />
               </AreaChart>
             </ResponsiveContainer>
           </div>
        </div>

        <div className="bg-white rounded-[32px] border border-slate-200 p-10 shadow-sm space-y-8">
           <h3 className="font-black text-slate-900 uppercase text-xs tracking-widest">Live Signals</h3>
           <div className="space-y-4 max-h-[300px] overflow-y-auto no-scrollbar">
              {interactionLogs.slice(0, 5).map((log, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-900 uppercase truncate w-32">{log.email}</span>
                    <span className="text-[8px] font-bold text-slate-400 mt-1">{new Date(log.ts).toLocaleTimeString()}</span>
                  </div>
                  <div className="px-3 py-1 bg-indigo-100 text-indigo-600 rounded-lg text-[8px] font-black uppercase">Opened</div>
                </div>
              ))}
              {interactionLogs.length === 0 && <p className="text-[10px] font-black text-slate-300 uppercase text-center py-10 tracking-widest">No Signal Detected</p>}
           </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }: any) => (
  <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm group hover:border-indigo-200 smooth-transition">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 bg-slate-50 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all`}>
      {icon}
    </div>
    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
    <p className="text-3xl font-black text-slate-900 mt-2 tracking-tighter">{value}</p>
  </div>
);

export default Tracker;
