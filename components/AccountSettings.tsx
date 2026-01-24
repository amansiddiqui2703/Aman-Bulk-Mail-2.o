
import React, { useState } from 'react';
import { Cloud, Plus, Trash2, X, Globe, Server, FileCode, Heart, Copy, Check, ExternalLink, Info } from 'lucide-react';
import { EmailAccount } from '../types';

interface AccountSettingsProps {
  accounts: EmailAccount[];
  setAccounts: React.Dispatch<React.SetStateAction<EmailAccount[]>>;
}

const GAS_SCRIPT_CONTENT = `/**
 * Automindz - High Performance Cloud Relay
 * Version: 2.2.0 - Threading Support
 */

const PROPERTIES = PropertiesService.getScriptProperties();

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const { to, subject, body, from_name, cc, bcc, threadId, campaignType } = data;
    const trackingUrl = ScriptApp.getService().getUrl() + "?type=open&id=" + encodeURIComponent(to);
    const htmlBody = body + '<br/><img src="' + trackingUrl + '" width="1" height="1" style="display:none !important;" />';
    
    const options = {
      name: from_name || "Outreach Team",
      htmlBody: htmlBody
    };
    
    if (cc) options.cc = cc;
    if (bcc) options.bcc = bcc;
    
    let resultThreadId = "";

    if (campaignType === 'reply' && threadId) {
      try {
        const thread = GmailApp.getThreadById(threadId);
        const message = thread.reply(htmlBody, options);
        resultThreadId = thread.getId();
      } catch (replyErr) {
        const msg = GmailApp.sendEmail(to, subject, "", options);
        resultThreadId = GmailApp.getMessageById(msg.getId()).getThread().getId();
      }
    } else {
      const msg = GmailApp.sendEmail(to, subject, "", options);
      const threads = GmailApp.search('to:' + to + ' subject:"' + subject + '"', 0, 1);
      if (threads.length > 0) resultThreadId = threads[0].getId();
    }
    
    return ContentService.createTextOutput(JSON.stringify({ 
      status: 'success', 
      msg: 'Dispatched via Cloud Node',
      threadId: resultThreadId,
      ts: new Date().getTime() 
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ 
      status: 'error', 
      msg: err.message 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  const type = e.parameter.type;
  if (type === 'open') {
    const email = e.parameter.id;
    const ts = new Date().getTime();
    let stats = PROPERTIES.getProperty('stats');
    stats = stats ? JSON.parse(stats) : {};
    if (!stats[email]) stats[email] = [];
    stats[email].push({ ts: ts, ua: e.parameter.ua || 'unknown' });
    PROPERTIES.setProperty('stats', JSON.stringify(stats));
    const pixel = Utilities.base64Decode("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
    return ContentService.createTextOutput("").setMimeType(ContentService.MimeType.TEXT).append(Utilities.newBlob(pixel, "image/gif").getDataAsString());
  }
  if (type === 'sync') {
    const stats = PROPERTIES.getProperty('stats') || "{}";
    return ContentService.createTextOutput(stats).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput("Automindz Relay Node Active").setMimeType(ContentService.MimeType.TEXT);
}`;

const AccountSettings: React.FC<AccountSettingsProps> = ({ accounts, setAccounts }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [showScriptModal, setShowScriptModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState<Partial<EmailAccount>>({ provider: 'gas' });

  const saveAccount = () => {
    if (!formData.email || !formData.name || !formData.relayUrl) return alert("Fill required fields (Email, Name, Relay URL)");
    setAccounts([...accounts, { id: Math.random().toString(36).substr(2, 9), ...formData } as EmailAccount]);
    setIsAdding(false);
    setFormData({ provider: 'gas' });
  };

  const copyScript = () => {
    navigator.clipboard.writeText(GAS_SCRIPT_CONTENT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      <div className="flex justify-between items-end border-b pb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Transmission Hub</h2>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-2">Manage your email relays</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setShowScriptModal(true)} 
            className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:bg-slate-200 transition-all"
          >
            <FileCode size={16} /> Get Relay Script
          </button>
          <button 
            onClick={() => setIsAdding(true)} 
            className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-xl flex items-center gap-2 hover:bg-indigo-500 transition-all"
          >
            <Plus size={16} /> Add Node
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {accounts.map(acc => (
          <div key={acc.id} className="bg-white p-8 rounded-3xl border shadow-sm group hover:border-indigo-600 transition-all">
             <div className="flex justify-between mb-6">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform"><Cloud size={24}/></div>
                <button onClick={() => setAccounts(accounts.filter(a => a.id !== acc.id))} className="text-slate-200 hover:text-rose-500"><Trash2 size={18}/></button>
             </div>
             <h4 className="font-black text-lg text-slate-900 uppercase tracking-tight truncate">{acc.name}</h4>
             <p className="text-xs font-bold text-slate-400 uppercase mt-1">{acc.email}</p>
             <div className="mt-6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <Heart size={10} className="text-emerald-500" fill="currentColor" />
                   <span className="text-[10px] font-black uppercase text-slate-400">Active</span>
                </div>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-slate-50 border rounded">{acc.provider}</span>
             </div>
          </div>
        ))}
        {accounts.length === 0 && (
          <div className="md:col-span-2 border-2 border-dashed rounded-3xl p-20 text-center opacity-20">
             <Server size={48} className="mx-auto mb-4" />
             <p className="font-black uppercase text-xs">No active nodes connected</p>
          </div>
        )}
      </div>

      {isAdding && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-[600] flex items-center justify-center p-4">
           <div className="bg-white p-10 rounded-[40px] w-full max-w-lg shadow-2xl animate-in zoom-in-95 border border-slate-200">
              <div className="flex justify-between items-center mb-8">
                 <h3 className="font-black text-2xl uppercase tracking-tight">Connect Node</h3>
                 <button onClick={() => setIsAdding(false)} className="text-slate-300 hover:text-slate-900"><X size={24}/></button>
              </div>
              <div className="space-y-4">
                 <div className="space-y-1">
                   <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Internal Alias</label>
                   <input type="text" placeholder="e.g. Outreach Master" className="w-full bg-slate-50 border rounded-xl px-6 py-4 font-bold text-sm focus:ring-2 focus:ring-indigo-500/10 outline-none" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} />
                 </div>
                 <div className="space-y-1">
                   <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Gmail Address</label>
                   <input type="email" placeholder="you@gmail.com" className="w-full bg-slate-50 border rounded-xl px-6 py-4 font-bold text-sm focus:ring-2 focus:ring-indigo-500/10 outline-none" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} />
                 </div>
                 <div className="space-y-1">
                   <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Relay Web App URL</label>
                   <input type="text" placeholder="https://script.google.com/macros/s/..." className="w-full bg-slate-50 border rounded-xl px-6 py-4 font-bold text-sm focus:ring-2 focus:ring-indigo-500/10 outline-none" value={formData.relayUrl || ''} onChange={e => setFormData({...formData, relayUrl: e.target.value})} />
                 </div>
                 <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3">
                    <Info size={16} className="text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-[10px] font-bold text-amber-700 leading-relaxed uppercase">You must deploy the GAS script first to get the Relay URL. Click "Get Relay Script" in the main Nodes tab.</p>
                 </div>
                 <button onClick={saveAccount} className="w-full py-5 bg-indigo-600 text-white rounded-xl font-black uppercase text-xs tracking-widest shadow-xl hover:bg-indigo-500 transition-all mt-4">Initialize Connection</button>
              </div>
           </div>
        </div>
      )}

      {showScriptModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[700] flex items-center justify-center p-4">
           <div className="bg-white rounded-[40px] w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-white/10 animate-in zoom-in-95">
              <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-600 text-white rounded-2xl"><FileCode size={24}/></div>
                    <div>
                       <h3 className="font-black text-xl uppercase tracking-tight">Gmail Connection Protocol</h3>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Follow these steps to bridge your Gmail account</p>
                    </div>
                 </div>
                 <button onClick={() => setShowScriptModal(false)} className="p-3 text-slate-300 hover:text-slate-900 transition-all rounded-full hover:bg-slate-100"><X size={24}/></button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-10 flex flex-col lg:flex-row gap-10">
                 <div className="lg:w-1/3 space-y-8">
                    <section className="space-y-4">
                       <h4 className="text-[11px] font-black text-slate-900 uppercase flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">1</span>
                          Create Script
                       </h4>
                       <p className="text-xs font-medium text-slate-500 leading-relaxed">
                          Open <a href="https://script.google.com" target="_blank" className="text-indigo-600 font-bold inline-flex items-center gap-1">Google Apps Script <ExternalLink size={10}/></a> and create a <b>New Project</b>.
                       </p>
                    </section>
                    
                    <section className="space-y-4">
                       <h4 className="text-[11px] font-black text-slate-900 uppercase flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">2</span>
                          Paste Code
                       </h4>
                       <p className="text-xs font-medium text-slate-500 leading-relaxed">
                          Delete any existing code in the editor and paste the protocol script provided on the right.
                       </p>
                    </section>

                    <section className="space-y-4">
                       <h4 className="text-[11px] font-black text-slate-900 uppercase flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">3</span>
                          Deploy Web App
                       </h4>
                       <ul className="text-xs font-medium text-slate-500 space-y-2 list-disc pl-4">
                          <li>Click <b>Deploy</b> → <b>New Deployment</b></li>
                          <li>Select Type: <b>Web App</b></li>
                          <li>Execute As: <b>Me</b></li>
                          <li>Who has access: <b>Anyone</b></li>
                       </ul>
                    </section>

                    <section className="space-y-4">
                       <h4 className="text-[11px] font-black text-slate-900 uppercase flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">4</span>
                          Connect
                       </h4>
                       <p className="text-xs font-medium text-slate-500 leading-relaxed">
                          Copy the <b>Web App URL</b> and paste it into the "Relay URL" field in the Add Node dialog.
                       </p>
                    </section>
                 </div>

                 <div className="lg:w-2/3 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Relay Script (relay.gs)</span>
                       <button 
                         onClick={copyScript} 
                         className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${copied ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                       >
                         {copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? 'Copied' : 'Copy Protocol'}
                       </button>
                    </div>
                    <div className="flex-1 bg-slate-950 rounded-3xl p-6 font-mono text-[11px] text-indigo-300 overflow-auto border border-white/5 leading-relaxed shadow-inner max-h-[400px]">
                       <pre className="whitespace-pre-wrap">{GAS_SCRIPT_CONTENT}</pre>
                    </div>
                 </div>
              </div>

              <div className="p-8 border-t bg-slate-50 flex justify-end gap-4">
                 <button onClick={() => setShowScriptModal(false)} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-xl hover:bg-indigo-600 transition-all">Understood</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default AccountSettings;
