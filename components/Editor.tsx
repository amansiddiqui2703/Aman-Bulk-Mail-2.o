
import React, { useState, useRef, useEffect } from 'react';
import { 
  Type, Sparkles, X, ShieldCheck, Bold, Italic, List, Eraser, ShieldAlert, RefreshCw, Users, Mail, Layers, MessageSquare
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { EditorMode } from '../types';

interface EditorProps {
  subject: string;
  subjectB?: string;
  abTestEnabled?: boolean;
  cc?: string;
  bcc?: string;
  campaignType?: 'new' | 'reply';
  content: string;
  onSubjectChange: (val: string) => void;
  onSubjectBChange?: (val: string) => void;
  onCcChange?: (val: string) => void;
  onBccChange?: (val: string) => void;
  onCampaignTypeChange?: (val: 'new' | 'reply') => void;
  onAbTestToggle?: () => void;
  onContentChange: (val: string) => void;
}

const Editor: React.FC<EditorProps> = ({ 
  subject, subjectB, abTestEnabled, cc, bcc, campaignType = 'new', content, 
  onSubjectChange, onSubjectBChange, onAbTestToggle, onContentChange,
  onCcChange, onBccChange, onCampaignTypeChange
}) => {
  const [mode, setMode] = useState<EditorMode>('manual');
  const [showAiModal, setShowAiModal] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isAuditLoading, setIsAuditLoading] = useState(false);
  const [auditResult, setAuditResult] = useState<string | null>(null);
  const [showAdvancedHeaders, setShowAdvancedHeaders] = useState(false);
  
  const richRef = useRef<HTMLDivElement>(null);

  const execCommand = (command: string, value: string = '') => {
    document.execCommand(command, false, value);
    if (richRef.current) onContentChange(richRef.current.innerHTML);
  };

  const auditDeliverability = async () => {
    setIsAuditLoading(true);
    setShowAuditModal(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this cold email for deliverability: 
        Subject: ${subject}
        Body: ${content}
        
        Provide:
        1. Deliverability Score (0-100)
        2. SPAM Word Analysis (identify specific words that trigger filters)
        3. HTML Structure Review
        4. Advice to stay out of Gmail's 'Promotions' or 'Spam' folders (Technical & Psychological).
        Format as clear sections with bullet points.`,
      });
      setAuditResult(response.text || "Audit service unavailable.");
    } catch (e) {
      setAuditResult("Error communicating with AI engine for audit.");
    } finally {
      setIsAuditLoading(false);
    }
  };

  useEffect(() => {
    if (richRef.current && mode === 'manual' && content !== richRef.current.innerHTML && document.activeElement !== richRef.current) {
      richRef.current.innerHTML = content;
    }
  }, [content, mode]);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/60 overflow-hidden flex flex-col min-h-[550px] max-h-[80vh] shadow-xl relative transition-all">
      <div className="bg-slate-900 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-indigo-600 p-2 rounded-xl text-white"><Type size={16} /></div>
          <div>
            <h3 className="font-extrabold text-white uppercase tracking-tight text-[10px]">Transmission Composer</h3>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-800 p-1 rounded-xl mr-2">
            <button 
              onClick={() => onCampaignTypeChange?.('new')} 
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${campaignType === 'new' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              <Layers size={12} /> New Approach
            </button>
            <button 
              onClick={() => onCampaignTypeChange?.('reply')} 
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${campaignType === 'reply' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              <MessageSquare size={12} /> Same Threaded
            </button>
          </div>
          <button onClick={() => setShowAdvancedHeaders(!showAdvancedHeaders)} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${showAdvancedHeaders ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
            <Mail size={12} /> Headers
          </button>
          <button onClick={auditDeliverability} className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[8px] font-black uppercase shadow-lg shadow-emerald-600/20">
            <ShieldCheck size={12} /> Anti-Spam Audit
          </button>
          <button onClick={() => setShowAiModal(true)} className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-[8px] font-black uppercase shadow-lg shadow-indigo-600/20"><Sparkles size={12} /> AI Rewrite</button>
        </div>
      </div>

      <div className="bg-slate-50 border-b border-slate-200/60 px-6 py-3 space-y-3 shrink-0">
        <div className="flex items-center gap-4">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest shrink-0 w-24">Subject:</span>
          <input type="text" placeholder="Primary subject line..." className="flex-1 bg-transparent border-none p-0 font-extrabold text-slate-900 focus:ring-0 text-xs" value={subject} onChange={(e) => onSubjectChange(e.target.value)} />
          <button onClick={onAbTestToggle} className={`text-[8px] font-black uppercase px-2 py-1 rounded ${abTestEnabled ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-500'}`}>A/B</button>
        </div>
        
        {abTestEnabled && (
          <div className="flex items-center gap-4 animate-in slide-in-from-top-1 border-t border-slate-200 pt-3">
            <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest shrink-0 w-24">Variant B:</span>
            <input type="text" placeholder="Testing subject..." className="flex-1 bg-transparent border-none p-0 font-extrabold text-slate-900 focus:ring-0 text-xs" value={subjectB || ''} onChange={(e) => onSubjectBChange?.(e.target.value)} />
          </div>
        )}

        {showAdvancedHeaders && (
          <div className="space-y-3 pt-3 border-t border-slate-200 animate-in slide-in-from-top-2">
            <div className="flex items-center gap-4">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest shrink-0 w-24">CC:</span>
              <input type="text" placeholder="cc@example.com" className="flex-1 bg-transparent border-none p-0 font-bold text-slate-700 focus:ring-0 text-[10px]" value={cc || ''} onChange={(e) => onCcChange?.(e.target.value)} />
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest shrink-0 w-24">BCC:</span>
              <input type="text" placeholder="bcc@example.com" className="flex-1 bg-transparent border-none p-0 font-bold text-slate-700 focus:ring-0 text-[10px]" value={bcc || ''} onChange={(e) => onBccChange?.(e.target.value)} />
            </div>
          </div>
        )}
      </div>

      <div className="bg-white border-b border-slate-200 p-2 flex items-center gap-1 shrink-0">
         <ToolbarButton onClick={() => execCommand('bold')} icon={<Bold size={14} />} title="Bold" />
         <ToolbarButton onClick={() => execCommand('italic')} icon={<Italic size={14} />} title="Italic" />
         <ToolbarButton onClick={() => execCommand('insertUnorderedList')} icon={<List size={14} />} title="List" />
         <ToolbarButton onClick={() => execCommand('removeFormat')} icon={<Eraser size={14} />} title="Clear Styling" />
         <div className="ml-auto flex gap-1">
            <button onClick={() => setMode('manual')} className={`px-4 py-1 rounded-lg text-[8px] font-black uppercase ${mode === 'manual' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-50'}`}>Designer</button>
            <button onClick={() => setMode('html')} className={`px-4 py-1 rounded-lg text-[8px] font-black uppercase ${mode === 'html' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-50'}`}>Source</button>
         </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {mode === 'manual' ? (
          <div 
            ref={richRef} 
            contentEditable 
            onInput={(e) => onContentChange(e.currentTarget.innerHTML)} 
            className="flex-1 p-8 outline-none overflow-y-auto prose max-w-none text-slate-700 text-sm focus:ring-2 focus:ring-indigo-50/50" 
          />
        ) : (
          <textarea value={content} onChange={(e) => onContentChange(e.target.value)} className="flex-1 p-8 bg-slate-950 text-indigo-300 font-mono text-[11px] resize-none outline-none leading-relaxed" />
        )}
      </div>

      {showAuditModal && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl z-[700] flex items-center justify-center p-6">
           <div className="bg-white rounded-[40px] w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95">
              <div className="p-8 border-b bg-emerald-50/50 flex justify-between items-center">
                 <div className="flex items-center gap-4">
                    <ShieldAlert className="text-emerald-600" />
                    <h3 className="text-xl font-black uppercase tracking-tight">AI Deliverability Intelligence</h3>
                 </div>
                 <button onClick={() => setShowAuditModal(false)} className="p-2 text-slate-300 hover:text-slate-900"><X size={24}/></button>
              </div>
              <div className="p-10 overflow-y-auto no-scrollbar">
                 {isAuditLoading ? (
                   <div className="py-20 flex flex-col items-center gap-4">
                      <RefreshCw className="animate-spin text-indigo-600" size={40} />
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Scanning content patterns...</p>
                   </div>
                 ) : (
                   <div className="prose prose-sm max-w-none text-slate-700 font-medium whitespace-pre-wrap leading-relaxed">
                      {auditResult}
                   </div>
                 )}
              </div>
           </div>
        </div>
      )}

      {showAiModal && (
        <div className="fixed inset-0 bg-slate-950/90 z-[700] flex items-center justify-center p-4">
           <div className="bg-white p-10 rounded-[40px] w-full max-w-xl shadow-2xl animate-in zoom-in-95">
              <h3 className="text-2xl font-black uppercase tracking-tight mb-6">AI Context Refinement</h3>
              <textarea placeholder="e.g., 'Make it more urgent but professional', or 'Add a post-script about a free demo'..." className="w-full h-40 bg-slate-50 border border-slate-200 rounded-2xl p-6 mb-6 font-bold text-sm focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none" value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} />
              <div className="flex gap-4">
                <button onClick={() => setShowAiModal(false)} className="flex-1 py-5 border-2 border-slate-100 text-slate-400 rounded-2xl font-black uppercase text-xs">Cancel</button>
                <button disabled={isAiLoading || !aiPrompt} onClick={async () => {
                  setIsAiLoading(true);
                  try {
                    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
                    const res = await ai.models.generateContent({
                      model: 'gemini-3-flash-preview',
                      contents: `Current content: ${content}. Apply these changes/style: ${aiPrompt}. Keep HTML structure if present.`,
                    });
                    onContentChange(res.text || '');
                    setShowAiModal(false);
                  } finally { setIsAiLoading(false); }
                }} className="flex-[2] py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs shadow-xl shadow-indigo-200">{isAiLoading ? 'Thinking...' : 'Apply AI Transformation'}</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const ToolbarButton = ({ onClick, icon, title }: any) => (
  <button onClick={onClick} title={title} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
    {icon}
  </button>
);

export default Editor;
