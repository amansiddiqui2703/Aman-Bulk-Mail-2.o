
import React, { useState, useCallback, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  Users, 
  BarChart3, 
  Settings, 
  Plus, 
  Trash2, 
  Zap, 
  ShieldCheck,
  Clock,
  LayoutDashboard,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  MessageSquarePlus,
  Shield,
  ChevronDown,
  RefreshCw,
  PlayCircle,
  Copy
} from 'lucide-react';
import Editor from './components/Editor';
import ContactManager from './components/ContactManager';
import Tracker from './components/Tracker';
import AccountSettings from './components/AccountSettings';
import CampaignRunner from './components/CampaignRunner';
import { EmailAccount, Contact, CampaignStats, EmailSettings, FollowUpStep } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'compose' | 'contacts' | 'tracker' | 'accounts'>('compose');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(-1); 
  
  const [accounts, setAccounts] = useState<EmailAccount[]>(() => {
    const saved = localStorage.getItem('gm_accounts');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [contacts, setContacts] = useState<Contact[]>(() => {
    const saved = localStorage.getItem('gm_contacts');
    return saved ? JSON.parse(saved) : [
      { email: 'test@example.com', name: 'Recipient Name' }
    ];
  });

  const [selectedAccountId, setSelectedAccountId] = useState<string>(() => {
    return localStorage.getItem('gm_selected_account_id') || '';
  });
  
  const [emailSettings, setEmailSettings] = useState<EmailSettings>(() => {
    const saved = localStorage.getItem('gm_email_settings');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.scheduledTime) parsed.scheduledTime = new Date(parsed.scheduledTime);
      return parsed;
    }
    return {
      delay: 5,
      subject: '',
      cc: '',
      bcc: '',
      scheduledTime: undefined,
      followUps: []
    };
  });
  
  const [editorContent, setEditorContent] = useState<string>(() => {
    return localStorage.getItem('gm_editor_content') || '<h1>Welcome {{name}}!</h1><p>Start composing your high-reputation sequence here...</p>';
  });

  const [isSending, setIsSending] = useState(false);
  const [targetContacts, setTargetContacts] = useState<Contact[]>([]);
  const [sessionStatus, setSessionStatus] = useState<'checking' | 'active' | 'offline'>('checking');

  useEffect(() => {
    localStorage.setItem('gm_accounts', JSON.stringify(accounts));
    if (!selectedAccountId && accounts.length > 0) {
      const valid = accounts.find(a => a.relayUrl);
      if (valid) setSelectedAccountId(valid.id);
    }
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem('gm_contacts', JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    localStorage.setItem('gm_email_settings', JSON.stringify(emailSettings));
  }, [emailSettings]);

  useEffect(() => {
    localStorage.setItem('gm_editor_content', editorContent);
  }, [editorContent]);

  useEffect(() => {
    if (selectedAccountId) {
      localStorage.setItem('gm_selected_account_id', selectedAccountId);
      verifySession(selectedAccountId);
    }
  }, [selectedAccountId]);

  const currentAccount = accounts.find(acc => acc.id === selectedAccountId);

  const verifySession = async (id: string) => {
    const acc = accounts.find(a => a.id === id);
    if (!acc || !acc.relayUrl) {
      setSessionStatus('offline');
      return;
    }
    setSessionStatus('checking');
    try {
      const res = await fetch(acc.relayUrl);
      const text = await res.text();
      setSessionStatus(text.includes('PONG') ? 'active' : 'offline');
    } catch {
      setSessionStatus('offline');
    }
  };

  const handleTestSend = async () => {
    if (!currentAccount || !currentAccount.relayUrl) {
       alert("Connect a profile first.");
       setActiveTab('accounts');
       return;
    }
    
    const subject = activeStepIndex === -1 ? emailSettings.subject : emailSettings.followUps[activeStepIndex].subject;
    const body = activeStepIndex === -1 ? editorContent : emailSettings.followUps[activeStepIndex].body;

    try {
      await fetch(currentAccount.relayUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          to: currentAccount.email,
          subject: "[TEST DISPATCH] " + (subject || "Signal Check"),
          body: body,
          from_name: currentAccount.name,
          cc: emailSettings.cc,
          bcc: emailSettings.bcc
        })
      });
      alert("Test wave sent to your inbox!");
    } catch (e) {
      alert("Relay error. Check Deployment URL.");
    }
  };

  const handleStartCampaign = (customList?: Contact[]) => {
    const list = customList || contacts;
    if (list.length === 0) return alert("Database is empty. Import leads first.");
    if (!currentAccount) return alert("Select a sending profile.");
    setTargetContacts(list);
    setIsSending(true);
  };

  const handleCampaignClose = (viewAnalytics = false) => {
    setIsSending(false);
    // Refresh contacts from local storage to sync with campaign results
    const saved = localStorage.getItem('gm_contacts');
    if (saved) {
      setContacts(JSON.parse(saved));
    }
    if (viewAnalytics) {
      setActiveTab('tracker');
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-sm">
      <aside className="w-72 bg-slate-900 text-white flex flex-col shrink-0 border-r border-white/5">
        <div className="p-8 flex items-center gap-4">
          <div className="bg-indigo-600 p-3 rounded-2xl shadow-2xl shadow-indigo-600/30">
            <Mail className="text-white" size={24} />
          </div>
          <span className="font-black text-2xl tracking-tighter uppercase">AutoMindz</span>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-8">
          <SidebarLink active={activeTab === 'compose'} onClick={() => setActiveTab('compose')} icon={<Send size={20} />} label="Compose" />
          <SidebarLink active={activeTab === 'contacts'} onClick={() => setActiveTab('contacts')} icon={<Users size={20} />} label="Database" />
          <SidebarLink active={activeTab === 'tracker'} onClick={() => setActiveTab('tracker')} icon={<BarChart3 size={20} />} label="Tracking" />
          <SidebarLink active={activeTab === 'accounts'} onClick={() => setActiveTab('accounts')} icon={<Settings size={20} />} label="Profiles" />
        </nav>

        <div className="p-6">
          <div className="bg-white/5 rounded-[32px] p-6 border border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <ShieldCheck className={sessionStatus === 'active' ? 'text-emerald-400' : 'text-rose-400'} size={18} />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                {sessionStatus === 'active' ? 'Engine Ready' : 'Offline'}
              </span>
            </div>
            <div className="space-y-3">
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider truncate">{currentAccount?.name || 'No User'}</p>
              <div className="flex items-center gap-2">
                 <div className={`w-1.5 h-1.5 rounded-full ${sessionStatus === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                 <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                   {sessionStatus === 'active' ? 'Safe-Connect Active' : 'Relay Disconnected'}
                 </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden bg-white">
        <header className="h-24 border-b border-slate-100 flex items-center justify-between px-12 shrink-0">
          <div className="flex items-center gap-6">
            <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">{activeTab}</h1>
            <div className="h-8 w-px bg-slate-100" />
            <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 border border-slate-100 rounded-2xl">
              <div className={`w-2 h-2 rounded-full ${sessionStatus === 'active' ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
              <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Authenticated Relay Protocol</span>
            </div>
          </div>
          <div className="flex items-center gap-8">
             <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Active Wave Sender</p>
                <div className="relative group">
                  <select 
                    className="bg-transparent border-none p-0 pr-8 text-sm font-black text-indigo-600 focus:ring-0 cursor-pointer text-right appearance-none"
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                  >
                    {accounts.length === 0 ? (
                      <option disabled value="">No Accounts</option>
                    ) : (
                      accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.email}</option>)
                    )}
                  </select>
                  <ChevronDown size={14} className="absolute right-0 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none" />
                </div>
             </div>
             <button 
               onClick={() => verifySession(selectedAccountId)}
               className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center border border-indigo-100 shadow-sm hover:bg-indigo-100 transition-all"
             >
               <RefreshCw size={20} className={`text-indigo-600 ${sessionStatus === 'checking' ? 'animate-spin' : ''}`} />
             </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-slate-50/30 p-12">
          <div className="max-w-7xl mx-auto space-y-12">
            {activeTab === 'compose' && (
              <div className="space-y-12 pb-40">
                <div className="bg-white rounded-[48px] shadow-sm border border-slate-200 p-12 grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-6">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                       <Copy size={14} /> Global Sequence Parameters
                    </label>
                    <div className="grid grid-cols-1 gap-6">
                      <div className="space-y-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase ml-2">Broadcast CC (Applied to all CSV rows)</span>
                        <input type="text" placeholder="boss@company.com, archive@auto.mindz" className="w-full h-16 bg-slate-50 border-slate-100 rounded-[24px] px-8 text-xs font-bold text-indigo-600" value={emailSettings.cc} onChange={(e) => setEmailSettings({...emailSettings, cc: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase ml-2">Broadcast BCC</span>
                        <input type="text" placeholder="tracker@internal.log" className="w-full h-16 bg-slate-50 border-slate-100 rounded-[24px] px-8 text-xs font-bold text-slate-500" value={emailSettings.bcc} onChange={(e) => setEmailSettings({...emailSettings, bcc: e.target.value})} />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                       <Clock size={14} /> Sequence Throttling
                    </label>
                    <div className="grid grid-cols-4 gap-3">
                      {[5, 10, 30, 60].map(s => (
                        <button key={s} onClick={() => setEmailSettings({...emailSettings, delay: s})} className={`h-16 rounded-[24px] font-black text-sm transition-all border ${emailSettings.delay === s ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-100' : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'}`}>
                          {s}s
                        </button>
                      ))}
                    </div>
                    <div className="space-y-2 pt-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase ml-2">Scheduled Activation</span>
                      <input 
                        type="datetime-local" 
                        className="w-full h-16 bg-slate-50 border-slate-100 rounded-[24px] px-8 text-xs font-bold text-slate-500" 
                        onChange={(e) => setEmailSettings({...emailSettings, scheduledTime: e.target.value ? new Date(e.target.value) : undefined})}
                      />
                    </div>
                  </div>
                </div>

                <Editor 
                  subject={emailSettings.subject}
                  content={editorContent} 
                  onSubjectChange={(val) => setEmailSettings({...emailSettings, subject: val})}
                  onContentChange={setEditorContent} 
                  onTestSend={handleTestSend} 
                  stepLabel="Base Wave Content"
                />
                
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-6">
                      <div className="w-20 h-20 rounded-[32px] bg-indigo-600 flex items-center justify-center text-white font-black shadow-2xl shadow-indigo-100 text-2xl">
                        {contacts.length}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900 uppercase tracking-tight">Leads in current database</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Ready for full batch execution</p>
                      </div>
                   </div>
                   <button 
                     onClick={() => handleStartCampaign()} 
                     className="px-20 py-8 bg-indigo-600 text-white rounded-[32px] font-black text-xl hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-200 flex items-center gap-6 active:scale-95 group"
                   >
                     <Zap size={28} className="group-hover:animate-pulse" /> START BATCH WAVE
                   </button>
                </div>
              </div>
            )}
            {activeTab === 'contacts' && <ContactManager contacts={contacts} setContacts={setContacts} />}
            {activeTab === 'tracker' && <Tracker campaigns={[]} />}
            {activeTab === 'accounts' && <AccountSettings accounts={accounts} setAccounts={setAccounts} />}
          </div>
        </div>
      </main>

      {isSending && currentAccount && (
        <CampaignRunner 
          contacts={targetContacts} 
          onClose={handleCampaignClose} 
          settings={emailSettings}
          account={currentAccount}
          emailData={{ subject: emailSettings.subject, body: editorContent }}
        />
      )}
    </div>
  );
};

const SidebarLink = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} className={`w-full flex items-center gap-5 px-8 py-5 rounded-[24px] transition-all ${active ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-950/40' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
    {icon} <span className="font-black text-[11px] uppercase tracking-widest">{label}</span>
  </button>
);

export default App;
