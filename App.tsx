
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Send, Users, Settings, Plus, Trash2, Zap, Globe, Activity, Mail, Sparkles, ShieldCheck, Cpu, Wand2, Search
} from 'lucide-react';
import Editor from './components/Editor';
import ContactManager from './components/ContactManager';
import Tracker from './components/Tracker';
import AccountSettings from './components/AccountSettings';
import CampaignRunner from './components/CampaignRunner';
import { EmailAccount, Contact, EmailSettings, DiscoveryResult } from './types';
import { GoogleGenAI } from "@google/genai";

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'compose' | 'contacts' | 'tracker' | 'accounts'>('compose');
  const [envError, setEnvError] = useState<string | null>(null);

  // Discovery State
  const [discoveryUrls, setDiscoveryUrls] = useState('');
  const [discoveryResults, setDiscoveryResults] = useState<DiscoveryResult[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(false);

  const [accounts, setAccounts] = useState<EmailAccount[]>(() => {
    try {
      const saved = localStorage.getItem('gm_accounts');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });
  
  const [contacts, setContacts] = useState<Contact[]>(() => {
    try {
      const saved = localStorage.getItem('gm_contacts');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  const [emailSettings, setEmailSettings] = useState<EmailSettings>(() => {
    const saved = localStorage.getItem('gm_email_settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch(e) { }
    }
    return { delay: 30, subject: '', abTestEnabled: false, cc: '', bcc: '', followUps: [], rotationMode: 'single', campaignType: 'new', includeUnsubscribe: true, trackingEnabled: true };
  });

  const [editorContent, setEditorContent] = useState<string>(() => localStorage.getItem('gm_editor_content') || '<h1>Hi {{name}}!</h1><p>I noticed your work at {{company}}.</p>');
  const [isSending, setIsSending] = useState(false);
  const [targetContacts, setTargetContacts] = useState<Contact[]>([]);

  useEffect(() => {
    if (!process.env.API_KEY) setEnvError("API Key Missing");
    else setEnvError(null);
  }, []);

  useEffect(() => {
    localStorage.setItem('gm_accounts', JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => localStorage.setItem('gm_contacts', JSON.stringify(contacts)), [contacts]);
  useEffect(() => localStorage.setItem('gm_email_settings', JSON.stringify(emailSettings)), [emailSettings]);
  useEffect(() => localStorage.setItem('gm_editor_content', editorContent), [editorContent]);

  const startDiscovery = useCallback(async (urlsToProcess: string[]) => {
    if (urlsToProcess.length === 0) return;
    setIsDiscovering(true);
    setDiscoveryResults(urlsToProcess.map(url => ({ website: url, emails: [], status: 'pending' })));

    for (let i = 0; i < urlsToProcess.length; i++) {
      const url = urlsToProcess[i];
      setDiscoveryResults(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'processing' } : r));
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `Find contact emails for the website: ${url}. Return ONLY a JSON object: {"emails": ["example@domain.com"]}`,
          config: { tools: [{ googleSearch: {} }], responseMimeType: 'application/json' }
        });
        const data = JSON.parse(response.text || '{"emails": []}');
        setDiscoveryResults(prev => prev.map((r, idx) => idx === i ? { ...r, emails: data.emails || [], status: 'completed' } : r));
      } catch (e) {
        setDiscoveryResults(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'failed' } : r));
      }
    }
    setIsDiscovering(false);
  }, []);

  const handleRunnerClose = (finished?: boolean, updated?: Contact[]) => {
    if (updated) {
      setContacts(prev => prev.map(c => {
        const up = updated.find(u => u.email === c.email);
        return up ? { ...c, ...up } : c;
      }));
    }
    setIsSending(false);
  };

  const initiateWave = () => {
    const activeLeads = emailSettings.campaignType === 'reply' 
      ? contacts.filter(c => c.threadId && c.status === 'sent')
      : contacts.filter(c => c.status === 'pending');
    
    if (activeLeads.length === 0) {
      return alert(emailSettings.campaignType === 'reply' ? "No leads found with existing thread IDs for follow-up." : "No pending leads found.");
    }
    setTargetContacts(activeLeads);
    setIsSending(true);
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans">
      <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-8 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
             <Zap className="text-white" size={16} fill="white" />
          </div>
          <span className="font-black text-xl tracking-tighter uppercase">Automindz</span>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          <SidebarLink active={activeTab === 'compose'} onClick={() => setActiveTab('compose')} icon={<Send size={18} />} label="Campaign" />
          <SidebarLink active={activeTab === 'contacts'} onClick={() => setActiveTab('contacts')} icon={<Users size={18} />} label="Leads" />
          <SidebarLink active={activeTab === 'tracker'} onClick={() => setActiveTab('tracker')} icon={<Activity size={18} />} label="Signals" />
          <SidebarLink active={activeTab === 'accounts'} onClick={() => setActiveTab('accounts')} icon={<Globe size={18} />} label="Nodes" />
        </nav>
        <div className="p-6">
           <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-4">
              <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Infrastructure</p>
              <p className="text-xs font-black text-white uppercase">{accounts.length} Active Nodes</p>
           </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b px-8 flex items-center justify-between shadow-sm z-10">
          <h1 className="font-black text-lg uppercase tracking-tight text-slate-900">{activeTab}</h1>
          <div className="flex items-center gap-4">
            {envError && <span className="text-[10px] font-bold text-rose-500 bg-rose-50 px-3 py-1 rounded-full uppercase border border-rose-100">{envError}</span>}
            <div className="bg-slate-100 p-1 rounded-xl flex border border-slate-200">
               <TabToggle active={emailSettings.rotationMode === 'single'} onClick={() => setEmailSettings({...emailSettings, rotationMode: 'single'})} label="Fixed" />
               <TabToggle active={emailSettings.rotationMode === 'round-robin'} onClick={() => setEmailSettings({...emailSettings, rotationMode: 'round-robin'})} label="Rotated" />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 no-scrollbar bg-slate-50/50">
          {activeTab === 'compose' && (
            <div className="max-w-4xl mx-auto space-y-6">
               <Editor 
                 subject={emailSettings.subject} 
                 subjectB={emailSettings.subjectB}
                 abTestEnabled={emailSettings.abTestEnabled}
                 cc={emailSettings.cc}
                 bcc={emailSettings.bcc}
                 campaignType={emailSettings.campaignType}
                 content={editorContent} 
                 onSubjectChange={s => setEmailSettings({...emailSettings, subject: s})} 
                 onSubjectBChange={s => setEmailSettings({...emailSettings, subjectB: s})}
                 onAbTestToggle={() => setEmailSettings({...emailSettings, abTestEnabled: !emailSettings.abTestEnabled})}
                 onCcChange={c => setEmailSettings({...emailSettings, cc: c})}
                 onBccChange={b => setEmailSettings({...emailSettings, bcc: b})}
                 onCampaignTypeChange={t => setEmailSettings({...emailSettings, campaignType: t})}
                 onContentChange={setEditorContent} 
               />
               <button onClick={initiateWave} className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-sm shadow-2xl hover:bg-indigo-600 transition-all active:scale-[0.98]">
                 Deploy Transmission Wave
               </button>
            </div>
          )}
          {activeTab === 'contacts' && <ContactManager contacts={contacts} setContacts={setContacts} discoveryState={{ discoveryUrls, setDiscoveryUrls, discoveryResults, setDiscoveryResults, isDiscovering, startDiscovery }} />}
          {activeTab === 'tracker' && <Tracker campaigns={[]} />}
          {activeTab === 'accounts' && <AccountSettings accounts={accounts} setAccounts={setAccounts} />}
        </div>
      </main>

      {isSending && (
        <CampaignRunner 
          contacts={targetContacts} 
          onClose={handleRunnerClose} 
          settings={emailSettings} 
          accounts={accounts} 
          emailData={{ 
            subject: emailSettings.subject, 
            subjectB: emailSettings.subjectB,
            abTestEnabled: emailSettings.abTestEnabled,
            cc: emailSettings.cc,
            bcc: emailSettings.bcc,
            body: editorContent 
          }} 
        />
      )}
    </div>
  );
};

const SidebarLink = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} className={`w-full flex items-center gap-4 px-6 py-4 rounded-xl transition-all ${active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
    {icon}
    <span className="font-bold text-xs uppercase tracking-widest">{label}</span>
  </button>
);

const TabToggle = ({ active, onClick, label }: any) => (
  <button onClick={onClick} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}>{label}</button>
);

export default App;
