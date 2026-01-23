
import React, { useState } from 'react';
import { Cloud, Plus, Trash2, Edit3, X, Copy, Check, Zap, Info, ExternalLink, Terminal, ShieldCheck, RefreshCw, Download, Upload } from 'lucide-react';
import { EmailAccount } from '../types';

interface AccountSettingsProps {
  accounts: EmailAccount[];
  setAccounts: React.Dispatch<React.SetStateAction<EmailAccount[]>>;
}

const AccountSettings: React.FC<AccountSettingsProps> = ({ accounts, setAccounts }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<EmailAccount>>({ provider: 'gas' });
  const [copied, setCopied] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [mode, setMode] = useState<'gas' | 'simulation'>('gas');

  const gasScriptCode = `/**
 * AUTOMINDZ ENGINE v5.0 - GLOBAL HUB (SYNC + TRACK + SEND)
 * Use this to keep all laptops in sync automatically.
 */
function doPost(e) {
  const props = PropertiesService.getUserProperties();
  try {
    const payload = JSON.parse(e.postData.contents);
    
    // MODE: SAVE DATABASE (SYNC PUSH)
    if (payload.type === 'push_db') {
      props.setProperty('db_contacts', JSON.stringify(payload.contacts));
      props.setProperty('db_settings', JSON.stringify(payload.settings));
      return ContentService.createTextOutput(JSON.stringify({ status: "SYNCED" })).setMimeType(ContentService.MimeType.JSON);
    }

    // MODE: SEND EMAIL
    const options = { name: payload.from_name, htmlBody: payload.body, cc: payload.cc, bcc: payload.bcc };
    let threadId = payload.threadId;

    if (threadId) {
      const thread = GmailApp.getThreadById(threadId);
      thread.reply(payload.body, options);
    } else {
      GmailApp.sendEmail(payload.to, payload.subject, "", options);
      Utilities.sleep(1500); 
      const threads = GmailApp.search('to:' + payload.to + ' subject:"' + payload.subject + '"', 0, 1);
      if (threads.length > 0) threadId = threads[0].getId();
    }
    return ContentService.createTextOutput(JSON.stringify({ status: "SUCCESS", threadId: threadId }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "ERROR", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  const type = e.parameter.type;
  const props = PropertiesService.getUserProperties();
  
  // MODE: TRACKING PIXEL
  if (type === 'track') {
    const email = e.parameter.email;
    if (email) {
      const stats = JSON.parse(props.getProperty('stats') || '{}');
      if (!stats[email]) stats[email] = [];
      stats[email].push({ ts: Date.now() });
      props.setProperty('stats', JSON.stringify(stats));
    }
    const gif = Utilities.base64Decode("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
    return ContentService.createTextOutput("").setMimeType(ContentService.MimeType.TEXT).append(Utilities.newBlob(gif, "image/gif").getDataAsString());
  }

  // MODE: ANALYTICS SYNC
  if (type === 'sync') {
    return ContentService.createTextOutput(props.getProperty('stats') || '{}').setMimeType(ContentService.MimeType.JSON);
  }

  // MODE: PULL DATABASE (SYNC PULL)
  if (type === 'pull_db') {
    const db = {
      contacts: JSON.parse(props.getProperty('db_contacts') || '[]'),
      settings: JSON.parse(props.getProperty('db_settings') || '{}')
    };
    return ContentService.createTextOutput(JSON.stringify(db)).setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput("Engine Active").setMimeType(ContentService.MimeType.TEXT);
}`;

  const saveAccount = () => {
    if (!formData.email || !formData.name || (mode === 'gas' && !formData.relayUrl)) {
      return alert("Please provide Name, Email, and your Google Script URL.");
    }
    const accountData = { ...formData, provider: mode, relayUrl: mode === 'gas' ? formData.relayUrl : 'SIMULATION' };
    if (editingId) {
      setAccounts(accounts.map(acc => acc.id === editingId ? { ...acc, ...accountData } as EmailAccount : acc));
      setEditingId(null);
    } else {
      setAccounts([...accounts, { id: Math.random().toString(36).substr(2, 9), ...accountData } as EmailAccount]);
    }
    setIsAdding(false);
  };

  const syncDatabase = async (direction: 'push' | 'pull', account: EmailAccount) => {
    if (!account.relayUrl || account.provider !== 'gas') return;
    setIsSyncing(true);
    try {
      if (direction === 'pull') {
        const res = await fetch(`${account.relayUrl}${account.relayUrl.includes('?') ? '&' : '?'}type=pull_db`);
        const data = await res.json();
        if (data.contacts) {
          localStorage.setItem('gm_contacts', JSON.stringify(data.contacts));
          localStorage.setItem('gm_email_settings', JSON.stringify(data.settings));
          alert("Satellite Pull Complete. Refreshing database...");
          window.location.reload();
        }
      } else {
        const payload = {
          type: 'push_db',
          contacts: JSON.parse(localStorage.getItem('gm_contacts') || '[]'),
          settings: JSON.parse(localStorage.getItem('gm_email_settings') || '{}')
        };
        await fetch(account.relayUrl, { method: 'POST', body: JSON.stringify(payload) });
        alert("Satellite Push Complete. Data mirrored to cloud.");
      }
    } catch (e) {
      alert("Sync Failed. Ensure GAS v5.0 is deployed and 'Access: Anyone' is set.");
    } finally {
      setIsSyncing(false);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 lg:space-y-10 animate-in fade-in duration-700 pb-20 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-slate-200 pb-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">Infrastructure</h2>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-2">v5.0 Multi-Laptop Global Hub</p>
        </div>
        <div className="flex gap-1 bg-slate-200/50 p-1 rounded-2xl">
           <button onClick={() => setMode('gas')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${mode === 'gas' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Cloud Engine</button>
           <button onClick={() => setMode('simulation')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${mode === 'simulation' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Simulation</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {isAdding ? (
            <div className="bg-white p-8 lg:p-10 rounded-[40px] border border-slate-200 shadow-2xl space-y-8 animate-in zoom-in-95">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-200"><Cloud size={24} /></div>
                  <h3 className="font-black text-2xl text-slate-900 uppercase tracking-tight">Configure {mode.toUpperCase()} Node</h3>
                </div>
                <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-300 transition-colors"><X size={24} /></button>
              </div>
              <div className="grid grid-cols-1 gap-6">
                 <Input label="Node Label" placeholder="Sales Laptop 01" value={formData.name} onChange={v => setFormData({...formData, name: v})} />
                 <Input label="Associated Email" placeholder="you@gmail.com" value={formData.email} onChange={v => setFormData({...formData, email: v})} />
                 {mode === 'gas' && (
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Script URL</label>
                      <input type="url" placeholder="https://script.google.com/..." className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-sm font-bold text-slate-900 focus:bg-white transition-all outline-none" value={formData.relayUrl || ''} onChange={e => setFormData({...formData, relayUrl: e.target.value})} />
                   </div>
                 )}
              </div>
              <button onClick={saveAccount} className="w-full py-6 bg-indigo-600 text-white rounded-[24px] font-black uppercase tracking-widest text-sm shadow-xl active:scale-[0.98] transition-all">Enable Global Hub</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {accounts.map(acc => (
                <div key={acc.id} className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm hover:shadow-xl transition-all flex flex-col group">
                  <div className="flex justify-between mb-8">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                      {acc.provider === 'gas' ? <Cloud size={28} /> : <Zap size={28} />}
                    </div>
                    <div className="flex gap-1">
                      {acc.provider === 'gas' && (
                        <>
                          <button title="Push Data to Cloud" onClick={() => syncDatabase('push', acc)} className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"><Upload size={18}/></button>
                          <button title="Pull Data from Cloud" onClick={() => syncDatabase('pull', acc)} className="p-2 text-slate-300 hover:text-emerald-600 transition-colors"><Download size={18}/></button>
                        </>
                      )}
                      <button onClick={() => { setEditingId(acc.id); setFormData(acc); setIsAdding(true); setMode(acc.provider as any); }} className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"><Edit3 size={18}/></button>
                      <button onClick={() => setAccounts(accounts.filter(a => a.id !== acc.id))} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 size={18}/></button>
                    </div>
                  </div>
                  <h4 className="font-black text-xl text-slate-900 uppercase tracking-tight truncate">{acc.name}</h4>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{acc.email}</p>
                  <div className="mt-10 pt-6 border-t border-slate-50 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                       <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">v5.0 Hub Live</span>
                    </div>
                    <div className="px-3 py-1 bg-slate-100 rounded-lg text-[9px] font-black text-slate-400 uppercase">SYNC ENABLED</div>
                  </div>
                </div>
              ))}
              <button onClick={() => { setIsAdding(true); setEditingId(null); setFormData({ provider: mode }); }} className="border-2 border-dashed border-slate-200 rounded-[40px] p-12 flex flex-col items-center justify-center text-slate-300 hover:text-indigo-500 transition-all group min-h-[240px]">
                <Plus size={32} /><span className="text-[11px] font-black uppercase tracking-widest mt-4">Add Global Node</span>
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 rounded-[40px] p-8 lg:p-10 text-white space-y-8 shadow-2xl relative border border-white/5">
            <h3 className="font-black text-xs uppercase tracking-[0.2em] flex items-center gap-2"><Terminal size={16} className="text-indigo-400"/> Satellite Sync Guide</h3>
            <div className="space-y-6">
              <GuideStep step="1" title="Node Mirroring" desc="Push your database from your main laptop. It's now stored securely in your Google Script Properties." />
              <GuideStep step="2" title="Zero Install Migration" desc="On Laptop B, simply enter your Node URL and click 'Pull'. All leads and analytics appear instantly." />
              <GuideStep step="3" title="Portable Access" desc="Anyone on your local network can access the bot if you share your laptop's IP address." />
            </div>
            <div className="pt-8 border-t border-white/10 space-y-4">
              <button onClick={() => copyCode(gasScriptCode)} className="w-full py-4 bg-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-white/20 transition-all">
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />} {copied ? 'V5.0 Code Copied' : 'Copy Global Hub Engine'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const GuideStep = ({ step, title, desc }: any) => (
  <div className="flex gap-4 group">
    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 font-black text-[10px] text-indigo-400 border border-white/5 group-hover:bg-indigo-600 group-hover:text-white transition-all">{step}</div>
    <div className="space-y-1">
      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-100">{title}</h4>
      <p className="text-[9px] font-bold text-slate-400 uppercase leading-relaxed">{desc}</p>
    </div>
  </div>
);

const Input = ({ label, placeholder, value, onChange, type = 'text' }: any) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <input type={type} placeholder={placeholder} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-sm font-bold text-slate-900 focus:bg-white transition-all outline-none" value={value || ''} onChange={e => onChange(e.target.value)} />
  </div>
);

export default AccountSettings;
