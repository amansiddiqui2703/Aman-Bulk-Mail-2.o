
import React, { useState } from 'react';
import { Users, Upload, UserPlus, Trash2, Mail, CheckCircle2, Zap, Send, Plus, Layers, Ban } from 'lucide-react';
import { Contact } from '../types';

interface ContactManagerProps {
  contacts: Contact[];
  setContacts: (contacts: Contact[]) => void;
  onZap?: (contact: Contact) => void;
}

const ContactManager: React.FC<ContactManagerProps> = ({ contacts, setContacts, onZap }) => {
  const [singleEmail, setSingleEmail] = useState('');
  const [singleName, setSingleName] = useState('');

  const isGlobalSuppressed = (email: string) => {
    const list = JSON.parse(localStorage.getItem('gm_suppressed') || '[]');
    return list.includes(email.toLowerCase().trim());
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const rows = text.split('\n');
        const newContacts: Contact[] = rows
          .map(row => {
            const parts = row.split(',').map(s => s?.trim());
            return { email: parts[0], name: parts[1], sequenceStep: 0 };
          })
          .filter(c => c.email && c.email.includes('@'));
        
        setContacts([...contacts, ...newContacts]);
      };
      reader.readAsText(file);
    }
  };

  const addSingle = () => {
    if (!singleEmail.includes('@')) return alert("Enter a valid email");
    setContacts([{ email: singleEmail, name: singleName, status: 'pending', sequenceStep: 0 }, ...contacts]);
    setSingleEmail('');
    setSingleName('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-indigo-50 text-indigo-600 rounded-3xl border border-indigo-100 shadow-sm">
              <UserPlus size={24} />
            </div>
            <h3 className="font-black text-lg uppercase tracking-tight text-slate-900">Single Lead Entry</h3>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <input type="text" placeholder="Target Name" className="w-full h-14 bg-slate-50 border-slate-200 rounded-2xl px-6 font-bold" value={singleName} onChange={(e) => setSingleName(e.target.value)} />
              <input type="email" placeholder="lead@domain.com" className="w-full h-14 bg-slate-50 border-slate-200 rounded-2xl px-6 font-bold text-indigo-600" value={singleEmail} onChange={(e) => setSingleEmail(e.target.value)} />
            </div>
            <button onClick={addSingle} className="w-full bg-indigo-600 text-white font-black py-5 rounded-[20px] hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center justify-center gap-2 active:scale-95">
              <Plus size={20} /> INJECT INTO PIPELINE
            </button>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-emerald-50 text-emerald-600 rounded-3xl border border-emerald-100 shadow-sm">
              <Upload size={24} />
            </div>
            <h3 className="font-black text-lg uppercase tracking-tight text-slate-900">Database Import (CSV)</h3>
          </div>
          <div className="border-2 border-dashed border-slate-100 rounded-[32px] p-8 flex flex-col items-center justify-center text-center group hover:border-indigo-300 transition-all cursor-pointer relative bg-slate-50/30">
            <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept=".csv,.txt" onChange={handleFileUpload} />
            <div className="bg-white p-5 rounded-full mb-4 group-hover:scale-110 transition-transform shadow-sm">
              <Upload size={32} className="text-slate-400 group-hover:text-indigo-600" />
            </div>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Drop CSV File Here</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/20">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-md text-indigo-600 border border-slate-100">
              <Users size={24} />
            </div>
            <div>
              <h3 className="font-black text-slate-900 uppercase tracking-tight">Lead Database</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{contacts.length} Total Targets</p>
            </div>
          </div>
        </div>
        <div className="max-h-[600px] overflow-y-auto overflow-x-hidden no-scrollbar">
          {contacts.length === 0 ? (
            <div className="p-32 text-center flex flex-col items-center">
              <Mail size={56} className="text-slate-200 mb-8" />
              <p className="font-black text-slate-300 uppercase tracking-widest text-sm">Database is Empty</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-400 uppercase font-black tracking-widest sticky top-0 z-10 backdrop-blur-md">
                <tr>
                  <th className="px-10 py-5">Recipient</th>
                  <th className="px-10 py-5">Integrity Status</th>
                  <th className="px-10 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {contacts.map((contact, idx) => {
                  const suppressed = isGlobalSuppressed(contact.email) || contact.bounceType === 'hard';
                  return (
                    <tr key={idx} className={`hover:bg-slate-50 group transition-all ${suppressed ? 'opacity-40 grayscale' : ''}`}>
                      <td className="px-10 py-6">
                        <div className="flex flex-col">
                          <span className={`text-sm font-black ${suppressed ? 'line-through text-slate-400' : 'text-slate-800'}`}>{contact.name || 'Anonymous'}</span>
                          <span className="text-xs font-bold text-indigo-600">{contact.email}</span>
                        </div>
                      </td>
                      <td className="px-10 py-6">
                         <div className="flex items-center gap-3">
                           {suppressed ? (
                             <div className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-black uppercase border border-rose-100 flex items-center gap-2">
                               <Ban size={12} /> Blacklisted
                             </div>
                           ) : contact.isReplied ? (
                             <div className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase border border-emerald-100">Replied</div>
                           ) : (
                             <div className="px-4 py-2 bg-slate-50 text-slate-400 rounded-xl text-[10px] font-black uppercase border border-slate-100">Step {contact.sequenceStep || 0}</div>
                           )}
                           {contact.bounceType === 'soft' && !suppressed && (
                             <div className="px-3 py-1 bg-amber-50 text-amber-600 rounded-lg text-[8px] font-black uppercase border border-amber-100">Retry Count: {contact.bounceCount || 0}</div>
                           )}
                         </div>
                      </td>
                      <td className="px-10 py-6 text-right">
                        {!suppressed && <button onClick={() => onZap?.(contact)} className="p-3 text-indigo-400 hover:text-indigo-600 mr-2"><Zap size={20}/></button>}
                        <button onClick={() => setContacts(contacts.filter((_, i) => i !== idx))} className="p-3 text-slate-200 hover:text-red-500 transition-all"><Trash2 size={20}/></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactManager;
