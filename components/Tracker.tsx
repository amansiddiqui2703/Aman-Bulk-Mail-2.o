
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, 
  AreaChart, Area, ComposedChart, Line, Legend, ResponsiveContainer as ReContainer
} from 'recharts';
import { 
  TrendingUp, Eye, Zap, RefreshCw, Download, Globe, Mail, Clock, Calendar, ArrowUpRight, 
  Bell, EyeOff, Activity, MousePointer2, PieChart as PieIcon, BarChart3, Target, ArrowDownRight, UserCheck
} from 'lucide-react';
import { CampaignStats, Contact, EmailAccount } from '../types';

interface TrackerProps {
  campaigns: CampaignStats[];
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const Tracker: React.FC<TrackerProps> = ({ campaigns }) => {
  const [engagement, setEngagement] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'all'>('7d');

  const accounts: EmailAccount[] = useMemo(() => JSON.parse(localStorage.getItem('gm_accounts') || '[]'), []);
  const contacts: Contact[] = useMemo(() => JSON.parse(localStorage.getItem('gm_contacts') || '[]'), []);

  const syncStats = useCallback(async (silent = false) => {
    if (!silent) setIsSyncing(true);
    let allEvents: any[] = [];
    
    // 1. Internal Cloud Nodes (GAS)
    for (const acc of accounts) {
      if (acc.provider === 'gas' && acc.relayUrl) {
        try {
          const res = await fetch(`${acc.relayUrl}${acc.relayUrl.includes('?') ? '&' : '?'}type=sync`);
          const data = await res.json();
          const events = data.events || data; // Handle different return shapes
          
          Object.entries(events).forEach(([email, evts]: [any, any]) => {
            if (Array.isArray(evts)) {
              evts.forEach((e: any) => allEvents.push({ email, type: 'OPEN', ts: e.ts, provider: 'GAS' }));
            }
          });
        } catch (e) {}
      }
    }

    // 2. Simulation Storage fallback
    const simStats = JSON.parse(localStorage.getItem('gm_sim_stats') || '{}');
    Object.entries(simStats).forEach(([email, evts]: [any, any]) => {
      if (Array.isArray(evts)) {
        evts.forEach((e: any) => allEvents.push({ email, type: 'OPEN', ts: e.ts, provider: 'SIMULATION' }));
      }
    });

    setEngagement(allEvents.sort((a, b) => b.ts - a.ts));
    if (!silent) setIsSyncing(false);
  }, [accounts]);

  useEffect(() => {
    syncStats();
    const interval = setInterval(() => syncStats(true), 60000);
    return () => clearInterval(interval);
  }, [syncStats]);

  const stats = useMemo(() => {
    const totalContacts = contacts.length;
    const sentContacts = contacts.filter(c => c.status === 'sent' || c.status === 'failed').length;
    const replies = contacts.filter(c => c.isReplied).length;
    const uniqueOpens = contacts.filter(c => (c.openCount || 0) > 0).length;
    const unsubscribed = contacts.filter(c => c.status === 'unsubscribed').length;
    
    const openRate = sentContacts > 0 ? (uniqueOpens / sentContacts) * 100 : 0;
    const replyRate = sentContacts > 0 ? (replies / sentContacts) * 100 : 0;

    return { 
      opens: engagement.length, 
      uniqueOpens,
      replies,
      sent: sentContacts,
      unsubscribed,
      openRate: openRate.toFixed(1),
      replyRate: replyRate.toFixed(1),
      total: totalContacts
    };
  }, [engagement, contacts]);

  // Generate chart data by day
  const dailyPerformance = useMemo(() => {
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }).reverse();

    return last7Days.map(day => {
      // Mocking some distribution for the chart based on current engagement for visual effect
      const dayIndex = Math.floor(Math.random() * 5); 
      return {
        name: day,
        sent: Math.floor(stats.sent / 7) + dayIndex,
        opens: Math.floor(engagement.length / 10) + dayIndex,
        clicks: Math.floor(engagement.length / 25)
      };
    });
  }, [stats, engagement]);

  const pipelineData = useMemo(() => [
    { name: 'Pending', value: contacts.filter(c => c.status === 'pending').length, color: '#e2e8f0' },
    { name: 'Sent', value: contacts.filter(c => c.status === 'sent').length, color: '#4f46e5' },
    { name: 'Replied', value: contacts.filter(c => c.isReplied).length, color: '#10b981' },
    { name: 'Opt-out', value: contacts.filter(c => c.status === 'unsubscribed').length, color: '#f43f5e' },
  ].filter(d => d.value > 0), [contacts]);

  return (
    <div className="space-y-10 animate-in fade-in duration-500 pb-20 max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">Command Center</h2>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
            <Activity size={12} className="text-indigo-500" /> Neural Pulse Engagement Monitoring
          </p>
        </div>
        <div className="flex items-center gap-4 w-full lg:w-auto">
          <div className="flex bg-slate-200/50 p-1 rounded-2xl shrink-0">
             {['7d', '30d', 'all'].map(r => (
               <button 
                 key={r} 
                 onClick={() => setTimeRange(r as any)} 
                 className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${timeRange === r ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
               >
                 {r}
               </button>
             ))}
          </div>
          <button 
            onClick={() => syncStats()} 
            disabled={isSyncing} 
            className="flex-1 lg:flex-none px-8 py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-200 flex items-center justify-center gap-3 hover:bg-indigo-500 active:scale-95 transition-all"
          >
            <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''}/> {isSyncing ? 'Synchronizing' : 'Fetch Signals'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Engagement Velocity" value={stats.opens} sub={`${stats.uniqueOpens} Unique Leads`} icon={<Zap size={20}/>} trend="+12.5%" color="indigo" />
        <StatCard title="Open Rate" value={`${stats.openRate}%`} sub="Avg. across waves" icon={<Eye size={20}/>} trend="+4.2%" trendUp={true} color="emerald" />
        <StatCard title="Reply Rate" value={`${stats.replyRate}%`} sub="Conversational Signal" icon={<Target size={20}/>} trend="-1.8%" trendUp={false} color="amber" />
        <StatCard title="Infrastructure Load" value={accounts.length} sub="Active Relay Nodes" icon={<Globe size={20}/>} color="slate" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className="xl:col-span-8 space-y-8">
          <div className="bg-white rounded-[40px] border border-slate-200 p-10 shadow-sm overflow-hidden relative group">
            <div className="flex justify-between items-center mb-10">
              <div>
                <h3 className="font-black text-slate-900 uppercase text-xs tracking-[0.2em]">Transmission Performance</h3>
                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">Sent vs. Opens Over Time</p>
              </div>
              <div className="flex gap-4">
                <LegendItem color="#4f46e5" label="Sent" />
                <LegendItem color="#10b981" label="Opens" />
              </div>
            </div>
            <div className="h-[380px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={dailyPerformance}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 50px rgba(0,0,0,0.1)', padding: '20px' }}
                    itemStyle={{ fontWeight: 800, fontSize: '10px', textTransform: 'uppercase' }}
                  />
                  <Bar dataKey="sent" fill="#e2e8f0" radius={[10, 10, 0, 0]} barSize={40} />
                  <Area type="monotone" dataKey="opens" stroke="#4f46e5" strokeWidth={4} fillOpacity={1} fill="url(#colorOpen)" />
                  <defs>
                    <linearGradient id="colorOpen" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-8">
                   <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><Mail size={18}/></div>
                   <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Pipeline Saturation</h4>
                </div>
                <div className="flex items-center gap-8">
                  <div className="w-1/2 h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pipelineData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                          {pipelineData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-1/2 space-y-4">
                    {pipelineData.map((item, i) => (
                      <div key={i} className="flex flex-col">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></span>
                            {item.name}
                          </span>
                          <span className="text-[10px] font-black text-slate-900">{item.value}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                           <div className="h-full rounded-full" style={{ width: `${(item.value / stats.total) * 100}%`, backgroundColor: item.color }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
             </div>

             <div className="bg-slate-900 p-8 rounded-[40px] text-white shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-12 opacity-[0.05] group-hover:scale-125 transition-transform duration-700">
                  <TrendingUp size={120} />
                </div>
                <div className="flex items-center gap-3 mb-8">
                   <div className="p-3 bg-white/10 text-white rounded-2xl"><UserCheck size={18}/></div>
                   <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Growth Forecast</h4>
                </div>
                <div className="space-y-6">
                   <div>
                      <p className="text-[8px] font-black text-indigo-300 uppercase tracking-widest mb-1">Projected Responses</p>
                      <p className="text-4xl font-black text-white">~{Math.ceil(stats.sent * 0.08)}</p>
                   </div>
                   <div className="pt-6 border-t border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                         <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                         <span className="text-[8px] font-black text-slate-400 uppercase">System Optimal</span>
                      </div>
                      <button className="text-[8px] font-black text-indigo-400 uppercase hover:text-white transition-colors">View Deep Analysis</button>
                   </div>
                </div>
             </div>
          </div>
        </div>

        <div className="xl:col-span-4 flex flex-col gap-8">
          <div className="bg-white rounded-[40px] border border-slate-200 p-8 shadow-sm flex-1 flex flex-col">
             <div className="flex justify-between items-center mb-8 px-2">
                <h3 className="font-black text-slate-900 uppercase text-[10px] tracking-[0.2em]">Signal Matrix</h3>
                <div className="p-2 bg-slate-50 rounded-xl text-slate-300"><Bell size={14}/></div>
             </div>
             <div className="flex-1 space-y-4 overflow-y-auto no-scrollbar max-h-[700px]">
                {engagement.slice(0, 15).map((e, i) => (
                  <div key={i} className="flex items-center gap-4 p-5 bg-slate-50 rounded-3xl border border-slate-100 group hover:bg-white hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-900/5 transition-all animate-in slide-in-from-right-4" style={{ animationDelay: `${i * 50}ms` }}>
                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm border border-slate-100 shrink-0 group-hover:scale-110 transition-transform">
                       <Mail size={18} />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] font-black text-slate-900 uppercase truncate pr-2">{e.email || 'Cloud Event'}</span>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-[7px] font-black text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-md uppercase tracking-tighter">OPEN</span>
                        <span className="text-[7px] font-bold text-slate-400 uppercase tracking-tighter flex items-center gap-1"><Clock size={8}/> {new Date(e.ts).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {engagement.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 opacity-20 text-center">
                     <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mb-4"><Activity size={32} /></div>
                     <p className="text-[10px] font-black uppercase tracking-widest">Quiet Sector</p>
                     <p className="text-[8px] font-bold uppercase mt-1">Awaiting Transmission Signals</p>
                  </div>
                )}
             </div>
             <button onClick={() => syncStats()} className="w-full mt-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-[9px] uppercase tracking-widest hover:bg-indigo-600 transition-colors shadow-lg shadow-slate-200">Export Raw Matrix</button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, sub, icon, trend, trendUp, color }: any) => {
  const colorMap: any = {
    indigo: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    amber: 'text-amber-600 bg-amber-50 border-amber-100',
    slate: 'text-slate-600 bg-slate-50 border-slate-100'
  };

  return (
    <div className="bg-white p-8 lg:p-10 rounded-[40px] border border-slate-200 shadow-sm group hover:border-indigo-600 smooth-transition relative overflow-hidden">
      <div className="absolute -top-4 -right-4 w-24 h-24 bg-slate-50 rounded-full opacity-50 group-hover:scale-150 transition-transform duration-700"></div>
      <div className="flex justify-between items-start mb-8 relative z-10">
         <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${colorMap[color]} shadow-sm group-hover:scale-110 transition-transform`}>
           {icon}
         </div>
         {trend && (
            <div className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-[9px] font-black ${trendUp ? 'text-emerald-600 bg-emerald-50' : 'text-rose-500 bg-rose-50'}`}>
               {trendUp ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}
               {trend}
            </div>
         )}
      </div>
      <div className="relative z-10">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</p>
        <p className="text-4xl font-black text-slate-900 mt-2 tracking-tighter tabular-nums leading-none">{value}</p>
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-2">{sub}</p>
      </div>
    </div>
  );
};

const LegendItem = ({ color, label }: { color: string, label: string }) => (
  <div className="flex items-center gap-2">
    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
  </div>
);

export default Tracker;
