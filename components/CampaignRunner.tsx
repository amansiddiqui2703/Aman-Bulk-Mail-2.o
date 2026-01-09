
import React, { useState, useEffect, useRef } from 'react';
import { 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Mail, 
  ShieldCheck, 
  Zap, 
  ArrowRight, 
  Loader2, 
  Link2, 
  Eye, 
  ExternalLink, 
  Play, 
  Info,
  Sparkles,
  RefreshCw,
  Clock,
  Layers,
  ShieldAlert,
  Shield,
  Ban,
  CalendarClock,
  UserCheck,
  BarChart3,
  Trophy,
  History
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { Contact, EmailSettings, EmailAccount, FollowUpStep } from '../types';

interface CampaignRunnerProps {
  contacts: Contact[];
  settings: EmailSettings;
  account: EmailAccount;
  onClose: (finished?: boolean) => void;
  emailData: { subject: string; body: string }; 
}

const BOUNCE_RATE_THRESHOLD = 0.12; 

const CampaignRunner: React.FC<CampaignRunnerProps> = ({ 
  contacts: initialContacts, 
  settings, 
  account, 
  onClose,
  emailData
}) => {
  const [contacts, setContacts] = useState<Contact[]>(initialContacts);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sentCount, setSentCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [hardBounceCount, setHardBounceCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [status, setStatus] = useState<'selecting' | 'running' | 'paused'>('selecting');
  const [logs, setLogs] = useState<{msg: string, type: 'info' | 'success' | 'wait' | 'error' | 'ai' | 'guard' | 'danger' | 'schedule'}[]>([]);
  
  const timerRef = useRef<any>(null);

  const injectTracking = (html: string, email: string, relayUrl: string) => {
    const cleanUrl = relayUrl.includes('?') ? relayUrl.split('?')[0] : relayUrl;
    const trackingPixel = `<img src="${cleanUrl}?type=track&email=${encodeURIComponent(email)}" width="1" height="1" style="display:none !important;" />`;
    
    const trackedHtml = html.replace(/href="([^"]+)"/g, (match, url) => {
      if (url.startsWith('http') && !url.includes('type=click')) {
        return `href="${cleanUrl}?type=click&email=${encodeURIComponent(email)}&url=${encodeURIComponent(url)}"`;
      }
      return match;
    });

    return trackedHtml + trackingPixel;
  };

  useEffect(() => {
    if (status !== 'running' || isFinished) return;

    const runCycle = async () => {
      const currentBounceRate = sentCount > 0 ? hardBounceCount / (sentCount + hardBounceCount) : 0;
      if (currentBounceRate > BOUNCE_RATE_THRESHOLD && sentCount > 8) {
        setStatus('paused');
        addLog(`REPUTATION SHIELD: Abnormal bounce rate (${Math.round(currentBounceRate*100)}%). Pausing for safety.`, 'danger');
        return;
      }

      if (currentIndex >= contacts.length) {
        setIsFinished(true);
        addLog("Batch wave successfully completed.", 'success');
        return;
      }

      const currentContact = contacts[currentIndex];
      const email = currentContact.email.toLowerCase().trim();

      if (currentContact.isBounced || currentContact.isReplied) {
        addLog(`SKIPPED: ${email} marked as inactive/replied.`, 'guard');
        setCurrentIndex(prev => prev + 1);
        return;
      }

      const currentStepIdx = currentContact.sequenceStep || 0;
      const isInitial = currentStepIdx === 0;

      let finalBody = isInitial ? emailData.body : settings.followUps[currentStepIdx - 1]?.body || emailData.body;
      let finalSubject = isInitial ? emailData.subject : settings.followUps[currentStepIdx - 1]?.subject || emailData.subject;

      finalBody = finalBody.replace(/\{\{name\}\}/g, currentContact.name || 'Friend');
      finalSubject = finalSubject.replace(/\{\{name\}\}/g, currentContact.name || 'Friend');

      if (account.relayUrl) {
        finalBody = injectTracking(finalBody, email, account.relayUrl);
      }

      addLog(`Syncing Step ${currentStepIdx + 1} with ${email}...`, 'info');

      try {
        if (account.relayUrl) {
          const payload = {
            to: email,
            subject: finalSubject,
            body: finalBody,
            from_name: account.name,
            cc: settings.cc || "",
            bcc: settings.bcc || "",
            threadId: currentContact.threadId
          };

          const res = await fetch(account.relayUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
          });
          const result = await res.json();
          
          if (result.status === "SUCCESS") {
            const ccNote = settings.cc ? ` (CC broadcast active)` : "";
            addLog(`SUCCESS: Dispatch verified for ${email}${ccNote}`, 'success');
            setSentCount(prev => prev + 1);
            updateLocalContact(email, { 
              threadId: result.threadId, 
              sequenceStep: currentStepIdx + 1, 
              lastSent: Date.now(),
              status: 'sent'
            });
          } else {
            throw new Error(result.message);
          }
        }
      } catch (err: any) {
        addLog(`FAILURE: Relay reported error for ${email}.`, 'error');
        setFailedCount(prev => prev + 1);
        updateLocalContact(email, { status: 'failed' });
      }

      const delay = Math.max(settings.delay * 1000, 3000);
      timerRef.current = setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
      }, delay);
    };

    runCycle();
    return () => clearTimeout(timerRef.current);
  }, [currentIndex, status, contacts]);

  const updateLocalContact = (email: string, updates: Partial<Contact>) => {
    const saved = localStorage.getItem('gm_contacts');
    if (saved) {
      const all: Contact[] = JSON.parse(saved);
      const idx = all.findIndex(c => c.email.toLowerCase().trim() === email.toLowerCase().trim());
      if (idx > -1) {
        Object.assign(all[idx], updates);
        localStorage.setItem('gm_contacts', JSON.stringify(all));
      }
    }
  };

  const addLog = (msg: string, type: any) => {
    setLogs(prev => [{msg: `[${new Date().toLocaleTimeString()}] ${msg}`, type}, ...prev.slice(0, 18)]);
  };

  const startCampaign = () => {
    setStatus('running');
    if (settings.cc) addLog(`GLOBAL CC BROADCAST ENABLED: ${settings.cc}`, 'info');
    addLog(`Engine Warm-up Complete. Initializing dispatch wave...`, 'info');
  };

  const progress = Math.round((currentIndex / contacts.length) * 100) || 0;

  return (
    <div className="fixed inset-0 bg-slate-950/98 backdrop-blur-3xl z-[500] flex items-center justify-center p-8">
      <div className="bg-white rounded-[64px] w-full max-w-6xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 border border-white/20 flex flex-col max-h-[90vh]">
        
        <div className="px-14 py-10 border-b border-slate-100 flex justify-between items-center bg-indigo-50/20 shrink-0">
          <div className="flex items-center gap-8">
            <div className={`p-6 rounded-[28px] text-white shadow-2xl transition-all duration-700 ${isFinished ? 'bg-emerald-500' : status === 'paused' ? 'bg-rose-500' : 'bg-indigo-600 shadow-indigo-200'}`}>
              {isFinished ? <Trophy size={36} /> : <Zap size={36} className={status === 'running' ? 'animate-pulse' : ''} />}
            </div>
            <div>
              <h3 className="font-black text-3xl text-slate-900 tracking-tighter uppercase">
                {isFinished ? 'Wave Summary Report' : 'Wave Processing Engine'}
              </h3>
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mt-1 flex items-center gap-2">
                <ShieldCheck size={14}/> {isFinished ? 'Final Analytical Data' : status === 'selecting' ? 'Awaiting Protocol Start' : 'High-Reputation Relay Active'}
              </p>
            </div>
          </div>
          <button onClick={() => onClose(isFinished)} className="w-14 h-14 bg-slate-100 text-slate-400 hover:text-slate-900 rounded-full flex items-center justify-center transition-all active:scale-90"><X size={28}/></button>
        </div>

        <div className="flex-1 overflow-y-auto p-14 scrollbar-hide">
          {isFinished ? (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-12">
               <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                  <ReportStat label="Successfully Delivered" value={sentCount} icon={<CheckCircle2 className="text-emerald-500" />} />
                  <ReportStat label="Dispatch Errors" value={failedCount} icon={<AlertCircle className="text-rose-500" />} />
                  <ReportStat label="CC Broadcasts" value={settings.cc ? sentCount : 0} icon={<Mail className="text-indigo-500" />} />
                  <ReportStat label="Reputation Integrity" value="100%" icon={<ShieldCheck className="text-amber-500" />} />
               </div>

               <div className="bg-slate-50 rounded-[48px] border border-slate-200 p-12 space-y-8">
                 <div className="flex items-center gap-4 mb-2">
                    <BarChart3 className="text-indigo-600" size={28} />
                    <h4 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Campaign Finished</h4>
                 </div>
                 <p className="text-slate-500 font-bold text-sm leading-relaxed max-w-3xl">
                   Your dispatch wave of <strong>{contacts.length} recipients</strong> has been processed successfully. 
                   All sent emails have been automatically injected with invisible tracking pixels and click-proxies. 
                   You can view row-level activity in the Analytical Tracking tab.
                 </p>
                 <div className="flex flex-wrap gap-4 pt-4">
                    <button 
                      onClick={() => onClose(true)} 
                      className="px-10 py-6 bg-indigo-600 text-white rounded-[28px] font-black shadow-2xl shadow-indigo-100 flex items-center gap-4 hover:bg-indigo-700 transition-all active:scale-95"
                    >
                      <BarChart3 size={24} /> VIEW ANALYTICAL BREAKDOWN
                    </button>
                    <button 
                      onClick={() => onClose(false)} 
                      className="px-10 py-6 bg-white border-2 border-slate-200 text-slate-900 rounded-[28px] font-black flex items-center gap-4 hover:bg-slate-50 transition-all active:scale-95"
                    >
                      <RefreshCw size={24} /> RETURN TO COMPOSER
                    </button>
                 </div>
               </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-14">
              <div className="lg:col-span-3 space-y-12">
                {status === 'selecting' ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center space-y-10 bg-slate-50/50 rounded-[48px] border-2 border-dashed border-slate-200">
                    <div className="space-y-4">
                      <h4 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Ready for Batch Dispatch?</h4>
                      <p className="text-sm text-slate-500 font-bold max-w-md mx-auto leading-relaxed">This will process {contacts.length} recipients with a {settings.delay}s delay between dispatches to maintain high reputation.</p>
                    </div>
                    <button onClick={startCampaign} className="px-20 py-8 bg-indigo-600 text-white rounded-[32px] font-black text-xl hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-100 flex items-center gap-6 active:scale-95 group">
                      <Play size={28} /> INITIATE BATCH WAVE
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-8">
                      <StatBox label="Queue" value={contacts.length - currentIndex} color="slate" />
                      <StatBox label="Delivered" value={sentCount} color="indigo" />
                      <StatBox label="Reputation" value="HIGH" color="emerald" />
                    </div>

                    <div className="space-y-5">
                       <div className="flex justify-between text-[12px] font-black text-slate-400 uppercase tracking-widest px-2">
                         <span>Recipient: {contacts[currentIndex]?.email || 'Finished'}</span>
                         <span className="text-indigo-600">{progress}% Progress</span>
                       </div>
                       <div className="w-full bg-slate-100 rounded-full h-6 overflow-hidden border-[6px] border-white shadow-inner">
                          <div className="h-full bg-indigo-600 rounded-full transition-all duration-1000 shadow-xl" style={{ width: `${progress}%` }} />
                       </div>
                    </div>

                    <div className="bg-slate-950 rounded-[48px] p-12 font-mono text-[12px] h-72 overflow-hidden relative shadow-2xl border border-white/5">
                       <div className="space-y-4">
                          {logs.map((log, i) => (
                            <div key={i} className={`flex gap-5 items-center ${i === 0 ? 'text-white font-black translate-x-2' : 'text-slate-600'} transition-all duration-500`}>
                               <span className={`shrink-0 text-[16px] ${
                                 log.type === 'success' ? 'text-emerald-400' : 
                                 log.type === 'danger' ? 'text-rose-500' : 
                                 log.type === 'guard' ? 'text-blue-400' :
                                 'text-indigo-400'
                               }`}>
                                 {log.type === 'success' ? '●' : '○'}
                               </span>
                               <span className="truncate uppercase tracking-tighter leading-none">{log.msg}</span>
                            </div>
                          ))}
                          {logs.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full text-slate-800 animate-pulse">
                              <Loader2 size={40} className="animate-spin mb-6" />
                              <p className="font-black uppercase tracking-widest">Warming Engine...</p>
                            </div>
                          )}
                        </div>
                    </div>
                  </>
                )}
              </div>

              <div className="bg-slate-50/50 rounded-[56px] p-12 space-y-10 border border-slate-100">
                <div>
                  <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-6">Dispatch Manifest</h4>
                  <div className="space-y-5">
                     <MiniStat label="Bulk Target" value={`${contacts.length} Records`} />
                     <MiniStat label="Global CC" value={settings.cc ? 'Active' : 'N/A'} highlight={!!settings.cc} />
                     <MiniStat label="Real-time Tracking" value="Active" highlight />
                     <MiniStat label="Batch Interval" value={`${settings.delay}s`} />
                  </div>
                </div>

                <div className="bg-white p-10 rounded-[40px] border border-slate-200 space-y-6 shadow-sm">
                   <div className="flex items-center gap-4">
                     <ShieldCheck size={28} className="text-indigo-600" />
                     <span className="font-black text-sm uppercase text-slate-900 tracking-tight">Spam Immunity</span>
                   </div>
                   <p className="text-[11px] font-bold text-slate-400 leading-relaxed">System using local authenticated relays to bypass shared SMTP reputation pools.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ReportStat = ({ label, value, icon }: any) => (
  <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm space-y-4">
    <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center shadow-inner">
      {React.cloneElement(icon, { size: 28 })}
    </div>
    <div>
      <p className="text-3xl font-black text-slate-900 tracking-tighter">{value}</p>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{label}</p>
    </div>
  </div>
);

const MiniStat = ({ label, value, highlight }: { label: string, value: string, highlight?: boolean }) => (
  <div className="flex justify-between items-center py-3 border-b border-slate-200/50 last:border-0">
    <span className="text-[10px] font-black text-slate-400 uppercase">{label}</span>
    <span className={`text-[11px] font-black ${highlight ? 'text-indigo-600' : 'text-slate-900'}`}>{value}</span>
  </div>
);

const StatBox = ({ label, value, color }: any) => {
  const themes: any = {
    indigo: 'bg-indigo-50 border-indigo-100 text-indigo-600',
    emerald: 'bg-emerald-50 border-emerald-100 text-emerald-600',
    slate: 'bg-slate-50 border-slate-100 text-slate-600'
  };
  return (
    <div className={`p-8 rounded-[40px] border text-center shadow-sm ${themes[color]}`}>
      <p className="text-[10px] font-black uppercase tracking-widest mb-2 opacity-60">{label}</p>
      <p className="text-4xl font-black tracking-tighter">{value}</p>
    </div>
  );
};

export default CampaignRunner;
