
import React, { useMemo, useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { 
  TrendingUp, 
  MousePointer2, 
  Eye, 
  MailCheck, 
  AlertCircle, 
  Layers, 
  Users, 
  Clock, 
  Zap, 
  RefreshCw, 
  EyeOff, 
  MessageSquare, 
  ShieldAlert, 
  UserMinus,
  FileSpreadsheet,
  Download,
  Filter
} from 'lucide-react';
import { CampaignStats, Contact, EmailAccount } from '../types';

interface TrackerProps {
  campaigns: CampaignStats[];
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const Tracker: React.FC<TrackerProps> = ({ campaigns }) => {
  const [syncData, setSyncData] = useState<any>({
    events: {},
    unsubscribes: {},
    replies: {},
    bounces: {}
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'opened' | 'replied' | 'bounced'>('all');

  const contacts: Contact[] = useMemo(() => {
    const saved = localStorage.getItem('gm_contacts');
    return saved ? JSON.parse(saved) : [];
  }, []);

  const accounts: EmailAccount[] = useMemo(() => {
    const saved = localStorage.getItem('gm_accounts');
    return saved ? JSON.parse(saved) : [];
  }, []);

  const syncStats = async () => {
    setIsSyncing(true);
    const combined: any = { events: {}, unsubscribes: {}, replies: {}, bounces: {} };
    
    for (const acc of accounts) {
      if (acc.relayUrl) {
        try {
          const syncUrl = `${acc.relayUrl}${acc.relayUrl.includes('?') ? '&' : '?'}type=sync`;
          const res = await fetch(syncUrl);
          const data = await res.json();
          Object.assign(combined.events, data.events || {});
          Object.assign(combined.unsubscribes, data.unsubscribes || {});
          Object.assign(combined.replies, data.replies || {});
          Object.assign(combined.bounces, data.bounces || {});
        } catch (e) {
          console.error("Sync failed for", acc.email, e);
        }
      }
    }
    
    setSyncData(combined);
    setIsSyncing(false);
  };

  const totalOpens = Object.keys(syncData.events).length;
  const totalReplies = Object.keys(syncData.replies).length;
  const totalBounces = Object.keys(syncData.bounces).length;
  const totalUnsubs = Object.keys(syncData.unsubscribes).length;

  const exportCSV = () => {
    const headers = [
      "email_address", "first_name", "last_name", "full_name", "company_name", 
      "website_url", "campaign_name", "email_subject", "email_sent_at", 
      "delivery_status", "bounce_type", "open_status", "open_count", 
      "first_opened_at", "last_opened_at", "reply_status", "replied_at", 
      "unsubscribe_status", "country", "timezone", "ip_address", 
      "device_type", "email_client"
    ];

    const rows = contacts
      .filter(c => {
        if (filterType === 'opened') return syncData.events[c.email.toLowerCase()];
        if (filterType === 'replied') return syncData.replies[c.email.toLowerCase()];
        if (filterType === 'bounced') return syncData.bounces[c.email.toLowerCase()];
        return true;
      })
      .map(c => {
        const email = c.email.toLowerCase().trim();
        const events = syncData.events[email] || [];
        const openEvents = events.filter((e: any) => e.type === 'track');
        const clickEvents = events.filter((e: any) => e.type === 'click');
        
        const firstOpen = openEvents.length > 0 ? new Date(openEvents[0].ts).toISOString() : '';
        const lastOpen = openEvents.length > 0 ? new Date(openEvents[openEvents.length - 1].ts).toISOString() : '';
        const repliedAt = syncData.replies[email] ? new Date(syncData.replies[email]).toISOString() : '';
        const bounceType = syncData.bounces[email] || 'none';
        
        return [
          email,
          c.firstName || c.name?.split(' ')[0] || '',
          c.lastName || c.name?.split(' ').slice(1).join(' ') || '',
          c.name || '',
          c.company || '',
          c.website || '',
          "AutoMindz Campaign", // Internal name updated
          "Dynamic Step " + (c.sequenceStep || 1),
          c.lastSent ? new Date(c.lastSent).toISOString() : '',
          bounceType !== 'none' ? 'bounced' : c.lastSent ? 'sent' : 'pending',
          bounceType,
          openEvents.length > 0 ? 'opened' : 'not opened',
          openEvents.length,
          firstOpen,
          lastOpen,
          syncData.replies[email] ? 'replied' : 'not replied',
          repliedAt,
          syncData.unsubscribes[email] ? 'yes' : 'no',
          c.country || '',
          c.timezone || '',
          openEvents.length > 0 ? openEvents[0].ip : '',
          openEvents.length > 0 ? openEvents[0].device : '',
          openEvents.length > 0 ? openEvents[0].client : ''
        ].map(val => `"${val}"`).join(',');
      });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `campaign_report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const sequenceData = useMemo(() => {
    const stats: Record<string, number> = { 'Uncontacted': 0, 'Initial Sent': 0, 'Follow-up 1': 0, 'Follow-up 2': 0, 'Replied': totalReplies, 'Bounced': totalBounces };
    contacts.forEach(c => {
      const step = c.sequenceStep || 0;
      if (syncData.replies[c.email.toLowerCase()]) return; 
      if (syncData.bounces[c.email.toLowerCase()]) return; 
      
      if (step === 0) stats['Uncontacted']++;
      else if (step === 1) stats['Initial Sent']++;
      else if (step === 2) stats['Follow-up 1']++;
      else stats['In Queue']++;
    });
    return Object.entries(stats).map(([name, value]) => ({ name, value }));
  }, [contacts, syncData]);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Campaign Intelligence</h2>
          <p className="text-slate-400 font-medium text-xs">Production-grade row-level analytics & CSV reporting.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-1.5 flex gap-1">
            {(['all', 'opened', 'replied', 'bounced'] as const).map(f => (
              <button 
                key={f}
                onClick={() => setFilterType(f)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${filterType === f ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:bg-slate-50'}`}
              >
                {f}
              </button>
            ))}
          </div>
          <button 
            onClick={exportCSV}
            className="flex items-center gap-3 bg-white text-slate-900 border border-slate-200 px-6 py-4 rounded-2xl font-black hover:bg-slate-50 transition-all shadow-sm active:scale-95"
          >
            <Download size={18} /> EXPORT CSV
          </button>
          <button 
            onClick={syncStats}
            disabled={isSyncing}
            className="flex items-center gap-3 bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-95 disabled:opacity-50"
          >
            {isSyncing ? <RefreshCw className="animate-spin" size={18} /> : <RefreshCw size={18} />}
            {isSyncing ? 'BUFFERING...' : 'SYNC ALL DATA'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Targets" value={contacts.length} icon={<Users />} color="indigo" />
        <StatCard title="Unique Opens" value={totalOpens} icon={<Eye />} color="emerald" />
        <StatCard title="Responses" value={totalReplies} icon={<MessageSquare />} color="indigo" />
        <StatCard title="Integrity Fail" value={totalBounces} icon={<ShieldAlert />} color="rose" />
        <StatCard title="Opt-Outs" value={totalUnsubs} icon={<UserMinus />} color="slate" />
        <StatCard title="Reputation" value={contacts.length > 0 ? Math.round(((contacts.length - totalBounces)/contacts.length)*100) + '%' : '100%'} icon={<Zap />} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-10">
            <div>
              <h3 className="font-black text-xl text-slate-900 uppercase tracking-tight">Sequence Funnel</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Status Progression Log</p>
            </div>
            <Layers className="text-indigo-600" size={24} />
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sequenceData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#64748b' }} width={100} />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={24}>
                  {sequenceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h3 className="font-black text-xl text-slate-900 uppercase tracking-tight">Deep Activity Feed</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Real-time interaction log</p>
            </div>
            <TrendingUp className="text-emerald-500" size={24} />
          </div>
          
          <div className="space-y-6 overflow-y-auto no-scrollbar flex-1">
             {Object.entries(syncData.events).map(([email, evts]: [any, any]) => {
               const lastEvt = evts[evts.length - 1];
               return (
                <div key={email} className="flex items-center justify-between group animate-in slide-in-from-bottom-2 duration-300 border-b border-slate-50 pb-4 last:border-0">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-indigo-600 font-black text-xs">
                      {lastEvt.device === 'Mobile' ? '📱' : '💻'}
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-800">{email}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[8px] font-black uppercase text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                          {lastEvt.client}
                        </span>
                        <span className="text-[8px] font-bold text-slate-300">
                          {new Date(lastEvt.ts).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-black text-emerald-600">
                      {evts.length} OPENS
                    </span>
                  </div>
                </div>
               );
             })}
             {Object.keys(syncData.events).length === 0 && (
               <div className="flex flex-col items-center justify-center py-20 text-slate-300">
                 <EyeOff size={40} className="mb-4 opacity-20" />
                 <p className="font-black uppercase text-[10px] tracking-widest">No Signals Captured</p>
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }: any) => {
  const colors: any = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    slate: 'bg-slate-50 text-slate-600 border-slate-100',
  };
  return (
    <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm space-y-3 hover:shadow-lg transition-all group">
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border shadow-sm group-hover:scale-110 transition-transform ${colors[color]}`}>
        {React.cloneElement(icon, { size: 18 })}
      </div>
      <div>
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
        <p className="text-xl font-black text-slate-900 tracking-tighter mt-0.5">{value}</p>
      </div>
    </div>
  );
};

export default Tracker;
