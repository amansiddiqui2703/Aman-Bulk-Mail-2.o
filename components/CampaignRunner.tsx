
import React, { useState, useEffect, useRef } from 'react';
import { X, Activity, Zap, FastForward, Clock, Laptop, ShieldCheck, AlertCircle, Timer, CheckCircle2, ShieldAlert, Search, Coffee } from 'lucide-react';
import { Contact, EmailSettings, EmailAccount } from '../types';

interface CampaignRunnerProps {
  contacts: Contact[];
  settings: EmailSettings;
  accounts: EmailAccount[];
  onClose: (finished?: boolean, updatedContacts?: Contact[]) => void;
  emailData: { 
    subject: string; 
    subjectB?: string; 
    abTestEnabled?: boolean; 
    cc?: string; 
    bcc?: string; 
    body: string 
  }; 
}

const CampaignRunner: React.FC<CampaignRunnerProps> = ({ contacts: initialContacts, settings, accounts, onClose, emailData }) => {
  const [contacts] = useState<Contact[]>(initialContacts);
  const [processedContacts, setProcessedContacts] = useState<Contact[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sentCount, setSentCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [status, setStatus] = useState<'selecting' | 'waiting' | 'running'>('selecting');
  const [logs, setLogs] = useState<{msg: string, type: 'success' | 'error' | 'info' | 'system' | 'neutral'}[]>([]);
  const [nextActionIn, setNextActionIn] = useState<number | null>(null);
  const [scheduledCountdown, setScheduledCountdown] = useState<string>('');
  
  const timerRef = useRef<any>(null);
  const countdownIntervalRef = useRef<any>(null);
  const scheduleIntervalRef = useRef<any>(null);

  const resolveSpintax = (text: string) => {
    return text.replace(/\{([^{}]+)\}/g, (_, choices) => {
      const parts = choices.split('|');
      return parts[Math.floor(Math.random() * parts.length)];
    });
  };

  const addLog = (msg: string, type: 'success' | 'error' | 'info' | 'system' | 'neutral' = 'info') => {
    setLogs(prev => [{ msg: `[${new Date().toLocaleTimeString()}] ${msg}`, type }, ...prev.slice(0, 99)]);
  };

  const applyPlaceholders = (text: string, contact: Contact) => {
    return text
      .replace(/\{\{name\}\}/g, contact.name || 'Friend')
      .replace(/\{\{company\}\}/g, contact.company || 'your organization')
      .replace(/\{\{website\}\}/g, contact.website || 'your site')
      .replace(/\{\{icebreaker\}\}/g, contact.icebreaker || "Hope you're having a great week!");
  };

  const getCurrentAccount = (idx: number): EmailAccount | null => {
    if (accounts.length === 0) return null;
    if (settings.rotationMode === 'round-robin') {
      return accounts[idx % accounts.length];
    }
    return accounts[0];
  };

  useEffect(() => {
    if (status !== 'waiting') return;
    const checkSchedule = () => {
      if (!settings.scheduledTime) {
        setStatus('running');
        return;
      }
      const now = new Date();
      const target = new Date(settings.scheduledTime);
      const diff = target.getTime() - now.getTime();
      if (diff <= 0) {
        clearInterval(scheduleIntervalRef.current);
        addLog("SCHEDULE REACHED: COMMENCING TRANSMISSION", "system");
        setStatus('running');
      } else {
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        setScheduledCountdown(`${h}h ${m}m ${s}s`);
      }
    };
    checkSchedule();
    scheduleIntervalRef.current = setInterval(checkSchedule, 1000);
    return () => clearInterval(scheduleIntervalRef.current);
  }, [status, settings.scheduledTime]);

  useEffect(() => {
    if (status !== 'running' || isFinished) return;

    const runCycle = async () => {
      if (currentIndex >= contacts.length) {
        setIsFinished(true);
        setNextActionIn(null);
        addLog("PROTOCOL FINALIZED: ALL NODES COMPLETED", "system");
        return;
      }

      const currentContact = contacts[currentIndex];
      const email = currentContact.email.toLowerCase().trim();
      const currentAccount = getCurrentAccount(currentIndex);

      if (!currentAccount) {
        addLog("CRITICAL FAIL: NO ACTIVE TRANSMISSION NODES", "error");
        setIsFinished(true);
        return;
      }

      addLog(`PROCESSING NODE: ${email} VIA [${currentAccount.name}]`, "neutral");

      if (currentContact.status === 'unsubscribed') {
        addLog(`SKIP: ${email} (UNSUBSCRIBED)`, "info");
        setCurrentIndex(prev => prev + 1);
        return;
      }

      let chosenSubject = emailData.subject;
      if (emailData.abTestEnabled && emailData.subjectB) {
        const isB = Math.random() > 0.5;
        chosenSubject = isB ? emailData.subjectB : emailData.subject;
        addLog(`A/B TEST: VARIANT ${isB ? 'B' : 'A'} SELECTED`, "info");
      }

      const finalSubject = applyPlaceholders(resolveSpintax(chosenSubject), currentContact);
      const finalBody = applyPlaceholders(resolveSpintax(emailData.body), currentContact);
      
      try {
        if (currentAccount.provider === 'gas' && currentAccount.relayUrl) {
          const res = await fetch(currentAccount.relayUrl, {
            method: 'POST',
            body: JSON.stringify({ 
              to: email, 
              subject: finalSubject, 
              body: finalBody, 
              from_name: currentAccount.name,
              cc: emailData.cc,
              bcc: emailData.bcc,
              threadId: currentContact.threadId,
              campaignType: settings.campaignType // 'new' or 'reply'
            })
          });
          const result = await res.json();
          if (result.status === 'error') throw new Error(result.msg);
          
          setProcessedContacts(prev => [...prev, { ...currentContact, status: 'sent', threadId: result.threadId || currentContact.threadId }]);
          addLog(`SENT: ${email} (RELAY: ${currentAccount.name})`, "success");
        } else {
          // Simulation or Local Node
          await new Promise(r => setTimeout(r, 600));
          setProcessedContacts(prev => [...prev, { ...currentContact, status: 'sent' }]);
          addLog(`SENT: ${email} (SIMULATED VIA: ${currentAccount.name})`, "success");
        }
        setSentCount(prev => prev + 1);
      } catch (err: any) {
        addLog(`FAIL: ${email} - ${err.message}`, "error");
        setFailedCount(prev => prev + 1);
      }

      if (currentIndex < contacts.length - 1) {
        const jitterMs = (Math.random() * 0.4 + 0.8) * settings.delay * 1000;
        const delayInSecs = Math.ceil(jitterMs / 1000);
        addLog(`COOLDOWN: ${delayInSecs}S BEFORE NEXT TRANSMISSION`, "system");
        setNextActionIn(delayInSecs);
        countdownIntervalRef.current = setInterval(() => setNextActionIn(prev => (prev ? prev - 1 : 0)), 1000);
        timerRef.current = setTimeout(() => {
          clearInterval(countdownIntervalRef.current);
          setCurrentIndex(prev => prev + 1);
        }, jitterMs);
      } else {
        setCurrentIndex(prev => prev + 1);
      }
    };

    runCycle();
    return () => { clearTimeout(timerRef.current); clearInterval(countdownIntervalRef.current); };
  }, [currentIndex, status, isFinished, contacts, emailData, accounts, settings]);

  const progress = Math.round((currentIndex / contacts.length) * 100) || 0;
  const activeNode = getCurrentAccount(currentIndex);

  return (
    <div className="fixed inset-0 bg-slate-950/90 z-[500] flex items-center justify-center p-4 lg:p-8 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-white rounded-[40px] w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-white/10 animate-in zoom-in-95">
        <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl">
              <Activity size={24} className={status === 'running' && !isFinished ? 'animate-pulse' : ''} />
            </div>
            <div>
              <h3 className="font-black text-xl text-slate-900 tracking-tight uppercase leading-none">Transmission Runner</h3>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-2 flex items-center gap-2">
                <FastForward size={10} className="text-indigo-400" /> {settings.campaignType === 'reply' ? 'Same Threaded Reply' : 'New Wave Deployment'}
              </p>
            </div>
          </div>
          <button onClick={() => onClose(isFinished, processedContacts)} className="p-3 text-slate-300 hover:text-slate-900 transition-all hover:bg-slate-100 rounded-full"><X size={24} /></button>
        </div>

        <div className="flex-1 p-8 lg:p-10 space-y-8 overflow-hidden flex flex-col">
          {status === 'selecting' ? (
            <div className="flex-1 flex flex-col items-center justify-center space-y-12 text-center max-w-2xl mx-auto">
               <div className="space-y-4">
                 <div className="mx-auto w-20 h-20 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mb-6"><Zap size={40} /></div>
                 <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">Initiate Global Batch</h2>
                 <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                   {settings.scheduledTime ? `Scheduled for: ${new Date(settings.scheduledTime).toLocaleString()}` : 'Launching immediate wave'}
                 </p>
               </div>
               <button onClick={() => setStatus(settings.scheduledTime ? 'waiting' : 'running')} className="w-full py-6 bg-slate-900 text-white rounded-[32px] font-black text-sm shadow-2xl active:scale-95 transition-all uppercase tracking-[0.2em] hover:bg-indigo-600">
                 {settings.scheduledTime ? 'Confirm Schedule' : 'Start Transmission'}
               </button>
            </div>
          ) : status === 'waiting' ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-10 animate-in zoom-in-95">
               <div className="relative">
                  <div className="w-40 h-40 rounded-full border-4 border-slate-100 border-t-indigo-500 animate-spin absolute inset-0"></div>
                  <div className="w-40 h-40 rounded-full flex items-center justify-center bg-indigo-50 text-indigo-600">
                    <Clock size={64} className="animate-pulse" />
                  </div>
               </div>
               <div className="space-y-4">
                  <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Transmission on Standby</h3>
                  <p className="text-6xl font-black text-indigo-600 tabular-nums tracking-tighter">{scheduledCountdown}</p>
               </div>
               <button onClick={() => setStatus('running')} className="px-10 py-4 border-2 border-slate-200 text-slate-400 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:border-indigo-600 hover:text-indigo-600 transition-all">Override and Start Now</button>
            </div>
          ) : (
            <>
              <div className="space-y-3 shrink-0">
                <div className="flex justify-between items-end text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                   <div className="flex items-center gap-3">
                      <span>Batch Progress: {progress}%</span>
                      {activeNode && <span className="text-indigo-600">NODE: {activeNode.name}</span>}
                   </div>
                   {nextActionIn !== null && nextActionIn > 0 && <span className="text-amber-500">Wait Cycle: {nextActionIn}s</span>}
                </div>
                <div className="h-6 w-full bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 p-1.5 shadow-inner">
                  <div className="h-full bg-indigo-600 rounded-lg transition-all duration-700 shadow-[0_0_15px_rgba(79,70,229,0.4)]" style={{ width: `${progress}%` }} />
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 overflow-hidden">
                 <div className="lg:col-span-8 bg-slate-950 rounded-[40px] p-8 font-mono text-[10px] text-indigo-300 overflow-y-auto no-scrollbar space-y-3 border border-white/5 shadow-2xl">
                    {logs.map((log, i) => (
                      <div key={i} className={`flex gap-4 leading-relaxed uppercase ${log.type === 'error' ? 'text-rose-400' : log.type === 'success' ? 'text-emerald-400 font-bold' : log.type === 'system' ? 'text-amber-400' : 'text-indigo-300'}`}>
                         <span className="opacity-20 shrink-0 w-8">{(logs.length - i).toString().padStart(2, '0')}</span>
                         <span className="break-all">{log.msg}</span>
                      </div>
                    ))}
                 </div>
                 
                 <div className="lg:col-span-4 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                       <div className="p-8 bg-white rounded-[32px] border border-slate-200 shadow-sm">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Dispatched</p>
                          <p className="text-5xl font-black text-emerald-600 tracking-tighter">{sentCount}</p>
                       </div>
                       <div className="p-8 bg-white rounded-[32px] border border-slate-200 shadow-sm">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Failed/Skipped</p>
                          <p className="text-5xl font-black text-rose-500 tracking-tighter">{failedCount}</p>
                       </div>
                    </div>
                    {isFinished && <button onClick={() => onClose(true, processedContacts)} className="w-full py-6 bg-slate-900 text-white rounded-[24px] font-black uppercase tracking-[0.2em] text-[10px] active:scale-95 transition-all shadow-xl hover:bg-emerald-600">Finalize Wave</button>}
                 </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CampaignRunner;
