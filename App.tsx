
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Send, Users, Settings, Plus, Trash2, Zap, ChevronDown, Globe, Activity, Info, Reply, Sparkles, ShieldCheck, Ban, Monitor
} from 'lucide-react';
import Editor from './components/Editor';
import ContactManager from './components/ContactManager';
import Tracker from './components/Tracker';
import AccountSettings from './components/AccountSettings';
import CampaignRunner from './components/CampaignRunner';
import { EmailAccount, Contact, EmailSettings } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'compose' | 'contacts' | 'tracker' | 'accounts' | 'suppression'>('compose');
  const [showDispatchConfig, setShowDispatchConfig] = useState(false);
  const [envError, setEnvError] = useState<string | null>(null);
  const [localIp, setLocalIp] = useState<string>('Detecting...');
  
  const [accounts, setAccounts] = useState<EmailAccount[]>(() => {
    try {
      const saved = localStorage.getItem('gm_accounts');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });
  
  const [contacts, setContacts] = useState<Contact[]>(() => {
    try {
      const saved = localStorage.getItem('gm_contacts');
      return saved ? JSON.parse(saved) : [{ id: 'LD-DEMO', email: 'test@example.com', name: 'Premium Lead', status: 'pending' }];
    } catch (e) { return []; }
  });

  const [selectedAccountId, setSelectedAccountId] = useState<string>(() => {
    return localStorage.getItem('gm_selected_account_id') || '';
  });
  
  const [emailSettings, setEmailSettings] = useState<EmailSettings>(() => {
    const saved = localStorage.getItem('gm_email_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.scheduledTime) parsed.scheduledTime = new Date(parsed.scheduledTime);
        if (!parsed.campaignType) parsed.campaignType = 'new';
        if (parsed.includeUnsubscribe === undefined) parsed.includeUnsubscribe = true;
        return parsed;
      } catch(e) { /* fallback */ }
    }
    return { 
      delay: 15, 
      subject: '', 
      cc: '', 
      bcc: '', 
      followUps: [], 
      rotationMode: 'single', 
      campaignType: 'new',
      includeUnsubscribe: true,
      trackingEnabled: true
    };
  });

  const [editorContent, setEditorContent] = useState<string>(() => localStorage.getItem('gm_editor_content') || '<h1>Hi {{name}}!</h1><p>Let\'s scale your outreach today.</p>');
  const [isSending, setIsSending] = useState(false);
  const [runnerMode, setRunnerMode] = useState<{ stepIndex: number; title: string }>({ stepIndex: -1, title: 'Initial Wave' });
  const [targetContacts, setTargetContacts] = useState<Contact[]>([]);

  useEffect(() => {
    const apiKey = (typeof process !== 'undefined' && process.env) ? process.env.API_KEY : undefined;
    if (!apiKey) setEnvError("Outreach AI Restricted");
    
    // Attempt local IP hint
    setLocalIp(window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname);
  }, []);

  useEffect(() => {
    localStorage.setItem('gm_accounts', JSON.stringify(accounts));
    if (!selectedAccountId && accounts.length > 0) {
      const first = accounts[0].id;
      setSelectedAccountId(first);
      localStorage.setItem('gm_selected_account_id', first);
    }
  }, [accounts, selectedAccountId]);

  useEffect(() => localStorage.setItem('gm_contacts', JSON.stringify(contacts)), [contacts]);
  useEffect(() => localStorage.setItem('gm_email_settings', JSON.stringify(emailSettings)), [emailSettings]);
  useEffect(() => localStorage.setItem('gm_editor_content', editorContent), [editorContent]);

  const currentAccount = useMemo(() => accounts.find(acc => acc.id === selectedAccountId), [accounts, selectedAccountId]);

  const updateContactsAfterSend = (updatedContacts: Contact[]) => {
    const newContactList = contacts.map(c => {
      const updated = updatedContacts.find(u => u.id === c.id);
      return updated ? updated : c;
    });
    setContacts(newContactList);
  };

  const suppressedEmails = useMemo(() => contacts.filter(c => c.status === 'suppressed' || c.status === 'unsubscribed'), [contacts]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <aside className="w-16 md:w-20 lg:w-64 glass-dark text-white flex flex-col shrink-0 relative z-50 smooth-transition shadow-2xl shadow-indigo-900/10">
        <div className="p-4 lg:p-8 flex items-center justify-center lg:justify-start gap-3">
          <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-600/30">
            <Zap size={20} className="text-white" />
          </div>
          <span className="hidden lg:block font-black text-xl tracking-tighter text-white uppercase">AUTOMINDZ</span>
        </div>
        
        <nav className="flex-1 px-2 lg:px-4 space-y-1.5 mt-4">
          <SidebarLink active={activeTab === 'compose'} onClick={() => setActiveTab('compose')} icon={<Send size={18} />} label="Campaigns" />
          <SidebarLink active={activeTab === 'contacts'} onClick={() => setActiveTab('contacts')} icon={<Users size={18} />} label="Leads" />
          <SidebarLink active={activeTab === 'suppression'} onClick={() => setActiveTab('suppression')} icon={<Ban size={18} />} label="Suppression" />
          <SidebarLink active={activeTab === 'tracker'} onClick={() => setActiveTab('tracker')} icon={<Activity size={18} />} label="Analytics" />
          <SidebarLink active={activeTab === 'accounts'} onClick={() => setActiveTab('accounts')} icon={<Globe size={18} />} label="Infrastructure" />
        </nav>

        <div className="p-4 lg:p-6 space-y-3">
           <div className="bg-white/5 border border-white/10 rounded-xl p-3 hidden lg:block">
              <div className="flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 ripple-pulse"></div>
                 <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest">Global Sync Active</span>
              </div>
           </div>
           <div className="bg-indigo-500/10 border border-white/5 rounded-xl p-3 hidden lg:block">
              <div className="flex items-center gap-2 mb-1">
                 <Monitor size={10} className="text-indigo-400" />
                 <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Office Access</span>
              </div>
              <p className="text-[9px] font-black text-white truncate">{localIp}</p>
           </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className="h-14 lg:h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-10 shrink-0 z-40">
          <div>
            <h1 className="text-lg font-black text-slate-900 tracking-tight uppercase leading-none">{activeTab}</h1>
            <p className="hidden sm:block text-[7px] font-black text-slate-400 uppercase tracking-widest mt-1">Multi-Laptop Protocol v5.0</p>
          </div>
          
          <div className="flex items-center gap-3 lg:gap-6">
            <div className="hidden md:flex bg-slate-100 p-0.5 rounded-lg">
              <TabToggle active={emailSettings.rotationMode === 'single'} onClick={() => setEmailSettings({...emailSettings, rotationMode: 'single'})} label="Single" />
              <TabToggle active={emailSettings.rotationMode === 'round-robin'} onClick={() => setEmailSettings({...emailSettings, rotationMode: 'round-robin'})} label="Rotated" />
            </div>
            <div className="relative group">
              <select 
                className="appearance-none bg-slate-50 border border-slate-200 text-[8px] font-black text-indigo-600 rounded-lg px-4 py-2 pr-8 cursor-pointer shadow-sm hover:bg-white transition-all outline-none uppercase tracking-widest"
                value={selectedAccountId} 
                onChange={e => setSelectedAccountId(e.target.value)}
              >
                {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.email}</option>)}
                {accounts.length === 0 && <option>Connect Node</option>}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={10} />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-8 no-scrollbar scroll-smooth">
          {activeTab === 'compose' && (
            <div className="max-w-4xl mx-auto space-y-6 pb-20">
               <div className="bg-white rounded-2xl lg:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <button 
                    onClick={() => setShowDispatchConfig(!showDispatchConfig)}
                    className="w-full px-6 lg:px-8 py-4 lg:py-5 flex items-center justify-between hover:bg-slate-50 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><Settings size={14}/></div>
                      <h3 className="font-black text-slate-900 uppercase text-[9px] tracking-widest">Protocol Sync & Deliverability</h3>
                    </div>
                    <ChevronDown size={14} className={`text-slate-300 transition-transform ${showDispatchConfig ? 'rotate-180' : ''}`} />
                  </button>
                  
                  {showDispatchConfig && (
                    <div className="px-6 lg:px-8 pb-6 lg:pb-8 pt-1 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-top-1">
                      <div className="space-y-4">
                        <InputGroup label="CC Monitor" placeholder="audit@company.com" value={emailSettings.cc} onChange={(v: string) => setEmailSettings({...emailSettings, cc: v})} />
                        <InputGroup label="BCC Vault" placeholder="archive@company.com" value={emailSettings.bcc} onChange={(v: string) => setEmailSettings({...emailSettings, bcc: v})} />
                        <div className="flex items-center gap-2 mt-4">
                          <input type="checkbox" id="unsub" checked={emailSettings.includeUnsubscribe} onChange={e => setEmailSettings({...emailSettings, includeUnsubscribe: e.target.checked})} className="rounded text-indigo-600 focus:ring-indigo-500" />
                          <label htmlFor="unsub" className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Auto-Include Unsubscribe Header</label>
                        </div>
                      </div>
                      <div className="bg-slate-50 p-4 lg:p-6 rounded-xl border border-slate-100 flex items-start gap-3">
                         <ShieldCheck size={16} className="text-indigo-400 mt-0.5"/>
                         <div>
                            <p className="text-[9px] font-black text-slate-700 uppercase mb-2">Anti-Spam Protocol</p>
                            <p className="text-[8px] font-bold text-slate-500 leading-relaxed uppercase tracking-tight">
                              Campaign threading and unsubscribe headers are globally managed. Your relay will automatically simulate human-like delays to protect domain reputation.
                            </p>
                         </div>
                      </div>
                    </div>
                  )}
               </div>

               <div className="space-y-8 lg:space-y-10">
                  <div className="space-y-4">
                    <div className="flex flex-col md:flex-row justify-between items-end gap-4 px-2">
                       <h2 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Wave 01 : Pulse</h2>
                       
                       <div className="flex items-center gap-3">
                         <div className="bg-slate-100 p-1 rounded-xl flex">
                            <button 
                              onClick={() => setEmailSettings({...emailSettings, campaignType: 'new'})}
                              className={`px-4 py-2 rounded-lg text-[8px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${emailSettings.campaignType === 'new' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}
                            >
                              <Sparkles size={10} /> New Approach
                            </button>
                            <button 
                              onClick={() => setEmailSettings({...emailSettings, campaignType: 'reply'})}
                              className={`px-4 py-2 rounded-lg text-[8px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${emailSettings.campaignType === 'reply' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                            >
                              <Reply size={10} /> Thread Reply
                            </button>
                         </div>

                         <button 
                           onClick={() => { 
                             setTargetContacts(contacts.filter(c => c.status !== 'suppressed' && c.status !== 'unsubscribed')); 
                             setRunnerMode({ stepIndex: -1, title: 'Genesis' }); 
                             setIsSending(true); 
                           }} 
                           className="px-6 py-2.5 bg-slate-900 text-white rounded-lg font-black text-[8px] uppercase tracking-widest shadow-lg active:scale-95 transition-all"
                         >
                           Execute Wave
                         </button>
                       </div>
                    </div>
                    
                    {emailSettings.campaignType === 'reply' && (
                       <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 flex items-center gap-3">
                          <Info size={14} className="text-indigo-500" />
                          <p className="text-[9px] font-bold text-indigo-700 uppercase tracking-tight">
                            Thread Mode Active. Emails will be sent as replies to previous conversations using existing Message-IDs.
                          </p>
                       </div>
                    )}

                    <Editor 
                      subject={emailSettings.subject} 
                      content={editorContent} 
                      onSubjectChange={s => setEmailSettings({...emailSettings, subject: s})} 
                      onContentChange={setEditorContent} 
                      stepLabel={emailSettings.campaignType === 'reply' ? 'Follow up reply' : 'Initial outreach'}
                    />
                  </div>

                  {emailSettings.followUps.map((step, idx) => (
                    <div key={step.id} className="bg-white rounded-2xl lg:rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
                       <div className="flex justify-between items-center">
                          <div className="flex items-center gap-3">
                             <div className="w-8 h-8 bg-indigo-600 text-white rounded-lg flex items-center justify-center font-black text-[10px] uppercase">0{idx+2}</div>
                             <h3 className="font-black text-slate-900 uppercase text-[9px] tracking-widest">Follow Loop</h3>
                          </div>
                          <button onClick={() => setEmailSettings({...emailSettings, followUps: emailSettings.followUps.filter(s => s.id !== step.id)})} className="p-1.5 text-slate-200 hover:text-rose-500 transition-colors"><Trash2 size={14}/></button>
                       </div>
                       <input type="text" className="w-full bg-slate-50 border-none rounded-lg px-4 py-2.5 font-black text-[9px] text-slate-900 focus:bg-white transition-all outline-none" placeholder="RE: Subject" value={step.subject} onChange={e => {
                          const updated = [...emailSettings.followUps];
                          updated[idx].subject = e.target.value;
                          setEmailSettings({...emailSettings, followUps: updated});
                       }} />
                       <textarea className="w-full h-24 lg:h-32 bg-slate-50 border-none rounded-xl p-4 font-medium text-xs text-slate-700 focus:bg-white transition-all outline-none resize-none no-scrollbar" value={step.body} onChange={e => {
                          const updated = [...emailSettings.followUps];
                          updated[idx].body = e.target.value;
                          setEmailSettings({...emailSettings, followUps: updated});
                       }} />
                    </div>
                  ))}

                  <button 
                    onClick={() => setEmailSettings({...emailSettings, followUps: [...emailSettings.followUps, { id: Math.random().toString(36).substr(2, 9), delayDays: 3, subject: "RE: " + emailSettings.subject, body: "Following up!" }]})}
                    className="w-full py-5 border-2 border-dashed border-slate-200 rounded-2xl text-slate-300 font-black uppercase text-[8px] tracking-[0.2em] hover:border-indigo-200 hover:text-indigo-400 transition-all flex items-center justify-center gap-2 active:scale-[0.99]"
                  >
                    <Plus size={12}/> Append Logic Link
                  </button>
               </div>
            </div>
          )}
          
          {activeTab === 'contacts' && <ContactManager contacts={contacts} setContacts={setContacts} />}
          {activeTab === 'suppression' && (
            <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-2">
              <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Suppression Registry</h2>
                  <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">{suppressedEmails.length} Restricted Entities</span>
                </div>
                <div className="space-y-3">
                  {suppressedEmails.length === 0 ? (
                    <div className="py-20 text-center flex flex-col items-center gap-4">
                      <ShieldCheck size={48} className="text-slate-100" />
                      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Registry is Empty</p>
                    </div>
                  ) : (
                    suppressedEmails.map(c => (
                      <div key={c.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex flex-col">
                          <span className="text-xs font-black text-slate-800">{c.email}</span>
                          <span className="text-[8px] font-black text-rose-400 uppercase tracking-widest mt-1">{c.status}</span>
                        </div>
                        <button onClick={() => setContacts(contacts.map(item => item.id === c.id ? {...item, status: 'pending'} : item))} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-[8px] font-black text-indigo-600 uppercase hover:bg-indigo-50 transition-all">Remove Restriction</button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
          {activeTab === 'tracker' && <Tracker campaigns={[]} />}
          {activeTab === 'accounts' && <AccountSettings accounts={accounts} setAccounts={setAccounts} />}
        </div>
      </main>

      {isSending && (
        <CampaignRunner 
          contacts={targetContacts} 
          onClose={(finished, updatedContacts) => {
             setIsSending(false);
             if (updatedContacts) updateContactsAfterSend(updatedContacts);
          }} 
          settings={emailSettings} 
          account={currentAccount!} 
          emailData={runnerMode.stepIndex === -1 ? { subject: emailSettings.subject, body: editorContent } : { subject: emailSettings.followUps[runnerMode.stepIndex].subject, body: emailSettings.followUps[runnerMode.stepIndex].body }} 
        />
      )}
    </div>
  );
};

const SidebarLink = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} title={label} className={`w-full flex items-center justify-center lg:justify-start gap-3 px-3 lg:px-5 py-3 lg:py-4 rounded-xl smooth-transition ${active ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/30' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>
    <div className="shrink-0">{icon}</div>
    <span className="hidden lg:block font-black text-[8px] uppercase tracking-widest">{label}</span>
  </button>
);

const TabToggle = ({ active, onClick, label }: any) => (
  <button 
    onClick={onClick} 
    className={`px-4 py-1.5 rounded-md text-[8px] font-black uppercase tracking-widest transition-all ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
  >
    {label}
  </button>
);

const InputGroup = ({ label, placeholder, value, onChange }: any) => (
  <div className="space-y-1.5">
    <label className="text-[7px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <input 
      type="text" 
      placeholder={placeholder} 
      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-bold text-slate-700 text-[10px] focus:bg-white transition-all outline-none" 
      value={value} 
      onChange={e => onChange(e.target.value)} 
    />
  </div>
);

export default App;
