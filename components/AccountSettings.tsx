
import React, { useState, useEffect } from 'react';
/* Added Shield to the imports from lucide-react */
import { Mail, Plus, ShieldCheck, Shield, Key, Globe, Trash2, Settings2, Info, AlertTriangle, Code, Copy, Check, Zap, Play, RefreshCw, Lightbulb, Edit3, Save } from 'lucide-react';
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
  const [verifying, setVerifying] = useState<string | null>(null);
  const [statusMap, setStatusMap] = useState<Record<string, 'online' | 'offline' | 'unknown'>>({});

  const gasCode = `/**
 * AutoMindz - Secure Relay Script v8.0 (Production Analytics Edition)
 */
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var options = {
      htmlBody: data.body,
      name: data.from_name || "Bulk Sender",
      cc: data.cc || "",
      bcc: data.bcc || "",
      replyTo: data.replyTo || ""
    };

    var sentMsg;
    if (data.threadId) {
      var thread = GmailApp.getThreadById(data.threadId);
      if (thread) {
        sentMsg = thread.replyAll(data.body, options);
      } else {
        sentMsg = GmailApp.sendEmail(data.to, data.subject, "", options);
      }
    } else {
      sentMsg = GmailApp.sendEmail(data.to, data.subject, "", options);
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "SUCCESS",
      threadId: sentMsg ? sentMsg.getThread().getId() : null,
      sentAt: new Date().toISOString()
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({status: "ERROR", message: err.toString()})).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  var params = e.parameter;
  var props = PropertiesService.getScriptProperties();
  
  if ((params.type === 'track' || params.type === 'click') && params.email) {
    var email = params.email.toLowerCase().trim();
    var now = new Date().getTime();
    var events = JSON.parse(props.getProperty('evt_' + email) || '[]');
    var lastEvent = events.length > 0 ? events[events.length - 1] : null;
    if (!lastEvent || (now - lastEvent.ts > 30000)) {
      var userAgent = e.user_agent || "";
      var event = {
        type: params.type,
        ts: now,
        ip: "REDACTED",
        ua: userAgent,
        device: userAgent.indexOf('Mobi') > -1 ? 'Mobile' : 'Desktop',
        client: userAgent.indexOf('Gmail') > -1 ? 'Gmail' : userAgent.indexOf('Outlook') > -1 ? 'Outlook' : 'Other'
      };
      events.push(event);
      props.setProperty('evt_' + email, JSON.stringify(events));
      if (params.type === 'unsubscribe') {
        var unsubs = JSON.parse(props.getProperty('unsub_list') || '{}');
        unsubs[email] = true;
        props.setProperty('unsub_list', JSON.stringify(unsubs));
      }
    }
    if (params.type === 'track') return ContentService.createTextOutput("").setMimeType(ContentService.MimeType.TEXT);
    if (params.type === 'click' && params.url) return HtmlService.createHtmlOutput('<script>window.location.href="' + params.url + '";</script>');
  }

  if (params.type === 'sync') {
    var allKeys = props.getKeys();
    var analytics = { events: {}, unsubscribes: {}, replies: {}, bounces: {} };
    allKeys.forEach(function(key) {
      if (key.indexOf('evt_') === 0) analytics.events[key.substring(4)] = JSON.parse(props.getProperty(key));
    });
    analytics.unsubscribes = JSON.parse(props.getProperty('unsub_list') || '{}');
    var threads = GmailApp.search('to:me -from:me', 0, 50);
    threads.forEach(function(t) {
      var msgs = t.getMessages();
      var last = msgs[msgs.length-1];
      if (last.getFrom().indexOf(Session.getActiveUser().getEmail()) === -1) {
        var email = last.getFrom().match(/<(.+?)>/);
        var clean = (email ? email[1] : last.getFrom()).toLowerCase().trim();
        analytics.replies[clean] = last.getDate().getTime();
      }
    });
    return ContentService.createTextOutput(JSON.stringify(analytics)).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput("PONG").setMimeType(ContentService.MimeType.TEXT);
}
`;

  const verifyRelay = async (acc: EmailAccount) => {
    if (!acc.relayUrl) return;
    setVerifying(acc.id);
    try {
      const res = await fetch(acc.relayUrl);
      const text = await res.text();
      if (text.includes("PONG")) {
        setStatusMap(prev => ({ ...prev, [acc.id]: 'online' }));
      } else {
        setStatusMap(prev => ({ ...prev, [acc.id]: 'offline' }));
      }
    } catch (e) {
      setStatusMap(prev => ({ ...prev, [acc.id]: 'offline' }));
    } finally {
      setVerifying(null);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(gasCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const saveAccount = () => {
    if (!formData.email || !formData.name || !formData.relayUrl) {
      alert("Please fill in all connection details.");
      return;
    }

    if (editingId) {
      setAccounts(accounts.map(acc => 
        acc.id === editingId ? { ...acc, ...formData } as EmailAccount : acc
      ));
      setEditingId(null);
    } else {
      const account: EmailAccount = {
        id: Math.random().toString(36).substr(2, 9),
        email: formData.email,
        name: formData.name,
        provider: 'gas',
        relayUrl: formData.relayUrl
      };
      setAccounts([...accounts, account]);
    }
    
    setIsAdding(false);
    setFormData({ provider: 'gas' });
  };

  const startEdit = (acc: EmailAccount) => {
    setEditingId(acc.id);
    setFormData(acc);
    setIsAdding(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Relay Infrastructure</h2>
          <p className="text-slate-500 font-medium">Manage your permanent Gmail bridge sessions.</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => { setIsAdding(true); setEditingId(null); setFormData({ provider: 'gas' }); }}
            className="flex items-center gap-2 bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
          >
            <Plus size={20} /> ADD NEW SESSION
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3">
          {isAdding ? (
            <div className="bg-white p-10 rounded-[40px] border-2 border-indigo-100 shadow-2xl space-y-8 animate-in zoom-in-95">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <div className="bg-indigo-50 border border-indigo-100 p-8 rounded-[32px] space-y-4">
                    <h3 className="font-black text-indigo-900 flex items-center gap-2 uppercase tracking-tight text-sm">
                      <ShieldCheck size={18} /> {editingId ? 'Updating Connection' : '1. Create your Bridge'}
                    </h3>
                    {!editingId && (
                      <ol className="text-xs text-indigo-700 space-y-3 font-medium list-decimal ml-4">
                        <li>Open <a href="https://script.google.com" target="_blank" className="underline font-black">Google Apps Script</a> in your target Gmail.</li>
                        <li>Paste the code on the right and click <strong>Deploy</strong>.</li>
                        <li>Select <strong>Web App</strong> (Execute as: "Me", Access: "Anyone").</li>
                      </ol>
                    )}
                    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex gap-3 mt-4">
                      <Shield className="text-emerald-600 shrink-0" size={18} />
                      <p className="text-[10px] text-emerald-700 font-bold leading-relaxed">
                        IDENTITY PROTECTED: This connection bypasses standard SMTP filters to prevent spam.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Connection Identity</label>
                    <input type="text" placeholder="Profile Name (e.g. Sales Account)" className="w-full bg-slate-50 border-slate-200 rounded-2xl p-4 font-bold" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                    <input type="email" placeholder="Gmail Address (e.g. user@gmail.com)" className="w-full bg-slate-50 border-slate-200 rounded-2xl p-4 font-bold text-indigo-600" value={formData.email || ''} onChange={(e) => setFormData({...formData, email: e.target.value})} />
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block pt-2">Deployment Web App URL</label>
                    <input type="text" placeholder="https://script.google.com/macros/s/..." className="w-full bg-slate-50 border-slate-200 rounded-2xl p-4 font-mono text-xs font-bold text-slate-600" value={formData.relayUrl || ''} onChange={(e) => setFormData({...formData, relayUrl: e.target.value})} />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Relay Script Source (v8.0)</label>
                    <button onClick={copyCode} className="text-indigo-600 hover:text-indigo-800 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                      {copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? 'Copied!' : 'Copy to Clipboard'}
                    </button>
                  </div>
                  <div className="bg-slate-900 rounded-[32px] p-6 h-[400px] overflow-hidden relative">
                    <pre className="text-indigo-300 font-mono text-[10px] h-full overflow-y-auto leading-relaxed no-scrollbar">
                      {gasCode}
                    </pre>
                    <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-slate-900 to-transparent"></div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 justify-end pt-8 border-t border-slate-100">
                <button onClick={() => { setIsAdding(false); setEditingId(null); }} className="px-8 py-4 font-black text-slate-400 uppercase text-[10px]">Cancel</button>
                <button onClick={saveAccount} className="px-16 py-4 bg-indigo-600 text-white font-black rounded-[24px] hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-100 active:scale-95 flex items-center gap-2">
                  <Save size={18} /> {editingId ? 'UPDATE SESSION' : 'ESTABLISH SESSION'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {accounts.filter(a => a.relayUrl).map(acc => (
                <div key={acc.id} className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden">
                  <div className="flex items-start justify-between mb-8 relative z-10">
                    <div className="bg-indigo-600 p-5 rounded-3xl text-white shadow-xl shadow-indigo-100">
                      <Globe size={32} />
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => startEdit(acc)} className="text-slate-200 hover:text-indigo-600 transition-colors p-2"><Edit3 size={20} /></button>
                      <button onClick={() => setAccounts(accounts.filter(a => a.id !== acc.id))} className="text-slate-200 hover:text-red-500 transition-colors p-2"><Trash2 size={20} /></button>
                    </div>
                  </div>
                  
                  <h3 className="font-black text-2xl text-slate-900 tracking-tight mb-1 relative z-10">{acc.name}</h3>
                  <p className="text-sm font-bold text-slate-400 mb-8 relative z-10">{acc.email}</p>
                  
                  <div className="flex items-center justify-between pt-6 border-t border-slate-50 relative z-10">
                    <button 
                      onClick={() => verifyRelay(acc)}
                      className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-xl transition-all"
                    >
                      {verifying === acc.id ? <RefreshCw size={14} className="animate-spin"/> : <Zap size={14}/>} 
                      {verifying === acc.id ? 'PINGING...' : 'VERIFY SESSION'}
                    </button>
                    
                    <div className="flex items-center gap-2">
                      <span className={`text-[9px] font-black uppercase ${statusMap[acc.id] === 'online' ? 'text-emerald-500' : statusMap[acc.id] === 'offline' ? 'text-red-500' : 'text-slate-300'}`}>
                        {statusMap[acc.id] === 'online' ? 'Live' : statusMap[acc.id] === 'offline' ? 'Timeout' : 'Saved'}
                      </span>
                      <div className={`w-3 h-3 rounded-full ${statusMap[acc.id] === 'online' ? 'bg-emerald-500 animate-pulse' : statusMap[acc.id] === 'offline' ? 'bg-red-500' : 'bg-slate-200'}`}></div>
                    </div>
                  </div>
                </div>
              ))}
              {accounts.filter(a => a.relayUrl).length === 0 && (
                 <div className="md:col-span-2 py-20 text-center border-2 border-dashed border-slate-100 rounded-[40px] bg-slate-50/30">
                   <Mail size={48} className="text-slate-200 mx-auto mb-4" />
                   <p className="text-sm font-black text-slate-300 uppercase tracking-widest">No Active Sessions Established</p>
                 </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-indigo-900 text-white p-8 rounded-[40px] shadow-xl space-y-6 border border-white/10">
            <div className="flex items-center gap-3">
              <Lightbulb className="text-indigo-300" size={24} />
              <h4 className="font-black text-sm uppercase tracking-tight">Session Protection</h4>
            </div>
            <div className="space-y-4">
              <p className="text-xs text-indigo-200 font-medium leading-relaxed">
                AutoMindz is designed for internal use. Your Relay URLs are saved <strong>locally</strong> in your browser.
              </p>
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-lg bg-indigo-700 flex items-center justify-center shrink-0 font-black text-[10px]">1</div>
                  <p className="text-[10px] font-bold text-indigo-100">Never share your Relay URL with anyone.</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-lg bg-indigo-700 flex items-center justify-center shrink-0 font-black text-[10px]">2</div>
                  <p className="text-[10px] font-bold text-indigo-100">You can add unlimited Gmail accounts. Switch them in the header.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountSettings;
