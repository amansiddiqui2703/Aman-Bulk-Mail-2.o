
import React, { useState } from 'react';
import { 
  Users, Upload, UserPlus, Trash2, Mail, Zap, Plus, Search, Globe, Loader2, Download, FileText
} from 'lucide-react';
import { Contact, DiscoveryResult } from '../types';

interface ContactManagerProps {
  contacts: Contact[];
  setContacts: (contacts: Contact[]) => void;
  discoveryState: {
    discoveryUrls: string;
    setDiscoveryUrls: (v: string) => void;
    discoveryResults: DiscoveryResult[];
    setDiscoveryResults: (v: DiscoveryResult[]) => void;
    isDiscovering: boolean;
    startDiscovery: (urls: string[]) => Promise<void>;
  };
}

const ContactManager: React.FC<ContactManagerProps> = ({ contacts, setContacts, discoveryState }) => {
  const { discoveryUrls, setDiscoveryUrls, discoveryResults, setDiscoveryResults, isDiscovering, startDiscovery } = discoveryState;
  const [singleEmail, setSingleEmail] = useState('');
  const [singleName, setSingleName] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const rows = text.split('\n');
        const newContacts: Contact[] = rows.map((row): Contact | null => {
          const parts = row.split(',').map(s => s?.trim());
          if (!parts[0] || !parts[0].includes('@')) return null;
          return { id: Math.random().toString(36).substr(2, 9), email: parts[0], name: parts[1], status: 'pending' };
        }).filter((c): c is Contact => c !== null);
        setContacts([...contacts, ...newContacts]);
      };
      reader.readAsText(file);
    }
  };

  const addSingle = () => {
    if (!singleEmail.includes('@')) return alert("Invalid email");
    const newContact: Contact = { id: Math.random().toString(36).substr(2, 9), email: singleEmail, name: singleName, status: 'pending' };
    setContacts([newContact, ...contacts]);
    setSingleEmail('');
    setSingleName('');
  };

  const handleDiscovery = () => {
    const urls = discoveryUrls.split('\n').map(u => u.trim()).filter(u => u);
    startDiscovery(urls);
  };

  const injectResult = (res: DiscoveryResult) => {
    const newContacts = res.emails.map(e => ({ id: Math.random().toString(36).substr(2, 9), email: e, status: 'pending' as const }));
    setContacts([...contacts, ...newContacts]);
    setDiscoveryResults(discoveryResults.filter(r => r.website !== res.website));
  };

  const downloadDiscoveryResultsAsCSV = () => {
    // Collect all emails found so far in the current session
    const allEmails: { email: string; source: string }[] = [];
    discoveryResults.forEach(res => {
      res.emails.forEach(email => {
        allEmails.push({ email, source: res.website });
      });
    });

    if (allEmails.length === 0) {
      alert("No emails found to download yet.");
      return;
    }

    // Create CSV content
    const csvRows = [
      ['Email', 'Website Source'],
      ...allEmails.map(item => [item.email, item.source])
    ];
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + csvRows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `discovered_emails_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hasResults = discoveryResults.some(r => r.emails.length > 0);

  return (
    <div className="space-y-8 pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border shadow-sm space-y-6">
          <div className="flex items-center gap-3">
             <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><UserPlus size={20}/></div>
             <h3 className="font-black text-slate-900 uppercase tracking-tight">Add Leads</h3>
          </div>
          <div className="space-y-4">
             <div className="grid grid-cols-2 gap-4">
                <input type="text" placeholder="Name" className="w-full bg-slate-50 border rounded-xl px-4 py-3 text-sm font-bold" value={singleName} onChange={e => setSingleName(e.target.value)} />
                <input type="email" placeholder="Email" className="w-full bg-slate-50 border rounded-xl px-4 py-3 text-sm font-bold" value={singleEmail} onChange={e => setSingleEmail(e.target.value)} />
             </div>
             <button onClick={addSingle} className="w-full py-4 bg-indigo-600 text-white rounded-xl font-black uppercase text-xs tracking-widest shadow-lg shadow-indigo-100">Add Lead</button>
          </div>
          <div className="pt-6 border-t">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Bulk Import</p>
             <label className="block w-full border-2 border-dashed border-slate-100 rounded-2xl p-8 text-center cursor-pointer hover:border-indigo-200 transition-colors">
                <Upload size={24} className="mx-auto text-slate-300 mb-2" />
                <p className="text-[10px] font-bold text-slate-500 uppercase">Upload CSV (Email, Name)</p>
                <input type="file" className="hidden" accept=".csv" onChange={handleFileUpload} />
             </label>
          </div>
        </div>

        <div className="bg-slate-900 p-8 rounded-3xl text-white shadow-xl flex flex-col space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
               <div className="p-3 bg-white/10 text-white rounded-2xl"><Search size={20}/></div>
               <h3 className="font-black text-white uppercase tracking-tight">Email finder</h3>
            </div>
            {hasResults && (
              <button 
                onClick={downloadDiscoveryResultsAsCSV} 
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-emerald-900/20"
              >
                <Download size={14} /> Download CSV
              </button>
            )}
          </div>
          <textarea 
            className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-4 text-sm font-bold text-indigo-100 focus:outline-none resize-none" 
            placeholder="Enter website URLs (one per line)..."
            value={discoveryUrls}
            onChange={e => setDiscoveryUrls(e.target.value)}
          />
          <button 
            disabled={isDiscovering} 
            onClick={handleDiscovery} 
            className="w-full py-4 bg-indigo-600 text-white rounded-xl font-black uppercase text-xs tracking-widest shadow-xl flex items-center justify-center gap-2 hover:bg-indigo-500 transition-all"
          >
            {isDiscovering ? <Loader2 className="animate-spin" size={16} /> : <Zap size={16}/>}
            {isDiscovering ? 'Searching...' : 'Search Websites'}
          </button>

          <div className="flex-1 space-y-3 max-h-48 overflow-y-auto no-scrollbar pr-1">
             {discoveryResults.map((res, i) => (
               <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 group hover:border-indigo-500/50 transition-all">
                  <div className="truncate flex-1">
                     <p className="text-[10px] font-bold text-white truncate">{res.website}</p>
                     <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                          res.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400' : 
                          res.status === 'failed' ? 'bg-rose-500/20 text-rose-400' : 'bg-indigo-500/20 text-indigo-400'
                        }`}>
                          {res.status}
                        </span>
                        {res.status === 'completed' && (
                          <span className="text-[8px] font-bold text-slate-400 uppercase">{res.emails.length} emails found</span>
                        )}
                     </div>
                  </div>
                  {res.status === 'completed' && res.emails.length > 0 && (
                    <button 
                      onClick={() => injectResult(res)} 
                      title="Add to database"
                      className="p-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-lg shadow-indigo-950"
                    >
                      <Plus size={16}/>
                    </button>
                  )}
               </div>
             ))}
             {discoveryResults.length === 0 && !isDiscovering && (
               <div className="py-10 text-center opacity-30">
                  <Globe size={32} className="mx-auto mb-2" />
                  <p className="text-[9px] font-black uppercase tracking-[0.2em]">Ready for discovery</p>
               </div>
             )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border shadow-sm overflow-hidden">
        <div className="p-6 border-b flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h3 className="font-black text-slate-900 uppercase text-xs">Lead Database ({contacts.length})</h3>
            <div className="h-4 w-px bg-slate-100"></div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Verified Outreach Pool</span>
          </div>
          <button onClick={() => setContacts([])} className="text-[10px] font-black text-rose-500 hover:text-rose-600 uppercase tracking-widest transition-colors">Clear All</button>
        </div>
        <div className="max-h-[400px] overflow-y-auto no-scrollbar">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b sticky top-0 z-10">
              <tr>
                <th className="px-6 py-4">Identity</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {contacts.map((contact, i) => (
                <tr key={contact.id} className="hover:bg-slate-50 group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 text-[10px] font-black">
                        {contact.name ? contact.name.charAt(0) : <Mail size={12}/>}
                      </div>
                      <div>
                        <p className="font-bold text-sm text-slate-800">{contact.name || 'Anonymous Lead'}</p>
                        <p className="text-xs text-indigo-600/70 font-medium">{contact.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg ${
                      contact.status === 'sent' ? 'bg-emerald-50 text-emerald-600' : 
                      contact.status === 'failed' ? 'bg-rose-50 text-rose-500' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {contact.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => setContacts(contacts.filter(c => c.id !== contact.id))} className="p-2 text-slate-300 hover:text-rose-500 transition-colors">
                      <Trash2 size={16}/>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {contacts.length === 0 && (
            <div className="p-20 text-center">
               <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                 <FileText size={40} className="text-slate-200" />
               </div>
               <p className="font-black uppercase text-xs text-slate-400 tracking-[0.2em]">Lead Database Empty</p>
               <p className="text-[10px] font-bold text-slate-300 uppercase mt-2">Import a CSV or use the Email Finder above</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactManager;
