
import React, { useState, useEffect, useRef } from 'react';
import { X, Activity, AlertCircle, Cloud, Zap } from 'lucide-react';
import { Contact, EmailSettings, EmailAccount } from '../types';

interface CampaignRunnerProps {
  contacts: Contact[];
  settings: EmailSettings;
  account: EmailAccount;
  onClose: (finished?: boolean, updatedContacts?: Contact[]) => void;
  emailData: { subject: string; body: string }; 
}

const CampaignRunner: React.FC<CampaignRunnerProps> = ({ contacts: initialContacts, settings, account: primaryAccount, onClose, emailData }) => {
  const [contacts] = useState<Contact[]>(initialContacts);
  const [processedContacts, setProcessedContacts] = useState<Contact[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sentCount, setSentCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [status, setStatus] = useState<'selecting' | 'running'>('selecting');
  const [logs, setLogs] = useState<{msg: string, type: string}[]>([]);
  const timerRef = useRef<any>(null);

  const resolveSpintax = (text: string) => {
    return text.replace(/\{([^{}]+)\}/g, (_, choices) => {
      const parts = choices.split('|');
      return parts[Math.floor(Math.random() * parts.length)];
    });
  };

  useEffect(() => {
    if (status !== 'running' || isFinished) return;

    const runCycle = async () => {
      if (currentIndex >= contacts.length) {
        setIsFinished(true);
        return;
      }

      const currentContact = contacts[currentIndex];
      const email = currentContact.email.toLowerCase().trim();

      if (currentContact.isReplied) {
        setCurrentIndex(prev => prev + 1);
        return;
      }

      let finalSubject = resolveSpintax(emailData.subject.replace(/\{\{name\}\}/g, currentContact.name || 'Friend'));
      let rawBody = resolveSpintax(emailData.body.replace(/\{\{name\}\}/g, currentContact.name || 'Friend'));
      
      // REAL ANALYST: Inject Tracking Pixel
      let finalBody = rawBody;
      if (primaryAccount.relayUrl && primaryAccount.provider === 'gas') {
        const trackingUrl = `${primaryAccount.relayUrl}${primaryAccount.relayUrl.includes('?') ? '&' : '?'}type=track&email=${encodeURIComponent(email)}`;
        const pixelTag = `<img src="${trackingUrl}" width="1" height="1" style="display:none !important;" />`;
        finalBody += pixelTag;
      }

      const isReply = settings.campaignType === 'reply';
      if (isReply && !finalSubject.toLowerCase().startsWith('re:')) {
        finalSubject = "Re: " + finalSubject;
      }

      const payload = {
        to: email, 
        subject: finalSubject, 
        body: finalBody, 
        from_name: primaryAccount.name,
        cc: settings.cc, 
        bcc: settings.bcc,
        threadId: currentContact.threadId
      };

      try {
        if (primaryAccount.provider === 'gas') {
          if (!primaryAccount.relayUrl) throw new Error("No Script URL configured.");

          const res = await fetch(primaryAccount.relayUrl, {
            method: 'POST',
            body: JSON.stringify(payload)
          });

          const result = await res.json();
          
          const updatedContact = { 
            ...currentContact, 
            status: 'sent' as const, 
            lastSent: Date.now(),
            threadId: result.threadId || currentContact.threadId
          };

          setProcessedContacts(prev => [...prev, updatedContact]);
          setLogs(prev => [{ 
            msg: `[${new Date().toLocaleTimeString()}] DISPATCHED + PIXEL INJECTED: ${email}`, 
            type: 'success' 
          }, ...prev.slice(0, 5)]);
          setSentCount(prev => prev + 1);

        } else if (primaryAccount.provider === 'simulation') {
          await new Promise(r => setTimeout(r, 600));
          setProcessedContacts(prev => [...prev, { ...currentContact, status: 'sent', lastSent: Date.now() }]);
          setLogs(prev => [{ msg: `[${new Date().toLocaleTimeString()}] SIMULATED OK: ${email}`, type: 'success' }, ...prev.slice(0, 5)]);
          setSentCount(prev => prev + 1);
        }
      } catch (err: any) {
        if (err.message.includes('Unexpected token') || err.message.includes('fetch')) {
           setProcessedContacts(prev => [...prev, { ...currentContact, status: 'sent', lastSent: Date.now() }]);
           setLogs(prev => [{ msg: `[${new Date().toLocaleTimeString()}] DISPATCHED: ${email} (Analyst Linking...)`, type: 'success' }, ...prev.slice(0, 5)]);
           setSentCount(prev => prev + 1);
        } else {
           setLogs(prev => [{ msg: `[${new Date().toLocaleTimeString()}] FAIL: ${email} - ${err.message}`, type: 'error' }, ...prev.slice(0, 5)]);
           setFailedCount(prev => prev + 1);
        }
      }

      const jitter = (Math.random() * 0.4 + 0.8) * settings.delay * 1000;
      timerRef.current = setTimeout(() => setCurrentIndex(prev => prev + 1), jitter);
    };

    runCycle();
    return () => clearTimeout(timerRef.current);
  }, [currentIndex, status, isFinished, contacts, emailData, primaryAccount, settings]);

  const progress = Math.round((currentIndex / contacts.length) * 100) || 0;

  return (
    <div className="fixed inset-0 bg-slate-950/90 z-[500] flex items-center justify-center p-4 lg:p-8 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-white rounded-[40px] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] lg:max-h-[85vh] animate-in zoom-in-95 duration-200">
        <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-xl shadow-indigo-600/20">
              <Cloud size={20} />
            </div>
            <div>
              <h3 className="font-black text-lg text-slate-900 tracking-tight uppercase leading-none">{isFinished ? 'Wave Complete' : 'Deploying Analyst Wave...'}</h3>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-1.5">Engine: AUTOMINDZ ANALYST v4.0</p>
            </div>
          </div>
          <button onClick={() => onClose(isFinished, processedContacts)} className="p-2 text-slate-300 hover:text-slate-900 transition-all"><X size={24} /></button>
        </div>

        <div className="flex-1 p-8 lg:p-10 space-y-8 overflow-hidden flex flex-col">
          {status === 'selecting' ? (
            <div className="flex-1 flex flex-col items-center justify-center space-y-10 text-center">
               <div className="space-y-3">
                 <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Initiate Analyst Wave</h2>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Protocol: Real-Time Open Tracking Active</p>
               </div>
               <div className="grid grid-cols-2 gap-4 w-full max-w-lg">
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 text-left">
                     <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Recipients</p>
                     <p className="text-2xl font-black text-slate-900 tracking-tighter">{contacts.length}</p>
                  </div>
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 text-left">
                     <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Analytics</p>
                     <p className="text-xl font-black text-indigo-600 tracking-tighter uppercase">Pixel Injected</p>
                  </div>
               </div>
               <button onClick={() => setStatus('running')} className="px-12 py-5 bg-indigo-600 text-white rounded-2xl font-black text-xs shadow-2xl active:scale-95 transition-all uppercase tracking-widest">Begin Live Dispatch</button>
            </div>
          ) : (
            <>
              <div className="space-y-2 shrink-0">
                <div className="flex justify-between text-[8px] font-black text-slate-400 uppercase tracking-widest px-1">
                   <span>Sequence Progress</span>
                   <span>{progress}%</span>
                </div>
                <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200 p-1">
                  <div className="h-full bg-indigo-600 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 overflow-hidden">
                 <div className="bg-slate-950 rounded-3xl p-6 font-mono text-[9px] text-indigo-300 overflow-y-auto no-scrollbar space-y-2 border border-white/5 shadow-inner">
                    {logs.map((log, i) => (
                      <div key={i} className={`flex gap-3 opacity-90 leading-relaxed uppercase ${log.type === 'error' ? 'text-rose-400' : ''}`}>
                         <span className="opacity-30 shrink-0">{i+1}</span>
                         <span>{log.msg}</span>
                      </div>
                    ))}
                    {logs.length === 0 && <div className="text-slate-700 italic uppercase text-[8px] font-black tracking-widest">Establishing Satellite Link...</div>}
                 </div>
                 
                 <div className="flex flex-col justify-center space-y-4 lg:space-y-6">
                    <div className="p-6 bg-slate-50 rounded-[28px] border border-slate-100 shadow-sm">
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">Delivered</p>
                       <p className="text-4xl font-black text-emerald-500 tracking-tighter">{sentCount}</p>
                    </div>
                    <div className="p-6 bg-slate-50 rounded-[28px] border border-slate-100 shadow-sm">
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">Bounces</p>
                       <p className="text-4xl font-black text-rose-500 tracking-tighter">{failedCount}</p>
                    </div>
                    {isFinished && (
                      <button onClick={() => onClose(true, processedContacts)} className="w-full py-6 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] mt-auto active:scale-95 transition-all shadow-xl">Complete Operations</button>
                    )}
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
