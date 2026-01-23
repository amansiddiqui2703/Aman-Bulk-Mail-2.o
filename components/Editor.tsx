
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Code, Type, Sparkles, X, Eye, Monitor, Smartphone, RefreshCw, FileText, AlertTriangle, Info, ChevronRight, PanelRightOpen, PanelRightClose, ShieldCheck
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { EditorMode } from '../types';

interface EditorProps {
  subject: string;
  content: string;
  onSubjectChange: (val: string) => void;
  onContentChange: (val: string) => void;
  onTestSend?: () => void;
  stepLabel?: string;
}

const SPAM_WORDS = ['free', 'winner', 'cash', 'earn', 'cheap', 'billion', 'money', 'viagra', 'act now', 'urgent', 'limited time', 'weight loss', 'credit card', 'mortgage', 'congratulations', 'income', '100%', 'guaranteed', 'no cost'];

const Editor: React.FC<EditorProps> = ({ subject, content, onSubjectChange, onContentChange, stepLabel }) => {
  const [mode, setMode] = useState<EditorMode>('manual');
  const [showAiModal, setShowAiModal] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isAuditLoading, setIsAuditLoading] = useState(false);
  const [auditResult, setAuditResult] = useState<string | null>(null);
  const [showTools, setShowTools] = useState(false);
  
  const richRef = useRef<HTMLDivElement>(null);

  const spamReport = useMemo(() => {
    const lower = (subject + ' ' + content).toLowerCase();
    const found = SPAM_WORDS.filter(word => lower.includes(word));
    return {
      found,
      level: found.length > 3 ? 'Critical' : found.length > 0 ? 'Warning' : 'Clean'
    };
  }, [subject, content]);

  const spintaxPreview = useMemo(() => {
    return content.replace(/\{([^{}]+)\}/g, (_, choices) => {
      const parts = choices.split('|');
      return parts[Math.floor(Math.random() * parts.length)];
    }).replace(/\{\{name\}\}/g, 'Lead');
  }, [content, showPreview]);

  useEffect(() => {
    if (richRef.current && mode === 'manual' && content !== richRef.current.innerHTML && document.activeElement !== richRef.current) {
      richRef.current.innerHTML = content;
    }
  }, [content, mode]);

  const handleManualInput = (e: React.FormEvent<HTMLDivElement>) => {
    onContentChange(e.currentTarget.innerHTML);
  };

  const generateWithAi = async () => {
    if (!aiPrompt) return;
    setIsAiLoading(true);
    try {
      const apiKey = (typeof process !== 'undefined' && process.env) ? process.env.API_KEY : '';
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Create a high-converting, professional bulk email based on: ${aiPrompt}. 
        Use clean HTML. Include spintax variants like {Hi|Hello} and use {{name}} for personalization. 
        Focus on deliverability. Step type: ${stepLabel}.`,
      });
      const aiContent = response.text?.trim() || '';
      onContentChange(aiContent);
      setShowAiModal(false);
      setAiPrompt('');
      setMode('manual');
    } catch (e) {
      alert("AI Service Unavailable. Check API Key.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const auditDeliverability = async () => {
    setIsAuditLoading(true);
    setShowAuditModal(true);
    try {
      const apiKey = (typeof process !== 'undefined' && process.env) ? process.env.API_KEY : '';
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this email subject and body for deliverability issues and spam triggers. 
        Subject: ${subject}
        Body: ${content}
        Provide a concise report with a score 1-100 and specific improvements to avoid spam filters.`,
      });
      setAuditResult(response.text || "Audit failed to generate.");
    } catch (e) {
      setAuditResult("Audit failed. Service temporarily unavailable.");
    } finally {
      setIsAuditLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/60 overflow-hidden flex flex-col min-h-[500px] max-h-[75vh] shadow-xl relative transition-all">
      <div className="bg-slate-900 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-indigo-600 p-2 rounded-xl text-white"><Type size={16} /></div>
          <div>
            <h3 className="font-extrabold text-white uppercase tracking-tight text-[10px]">Editor</h3>
            <div className={`text-[7px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest mt-0.5 inline-block ${spamReport.level === 'Clean' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500 text-white'}`}>
              Shield: {spamReport.level}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowPreview(true)} className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-[8px] font-black uppercase hover:text-white">
            <Eye size={12} /> <span className="hidden sm:inline">Preview</span>
          </button>
          <button onClick={auditDeliverability} className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[8px] font-black uppercase hover:bg-emerald-500 shadow-lg shadow-emerald-600/20">
            <ShieldCheck size={12} /> Deliverability
          </button>
          <button onClick={() => setShowAiModal(true)} className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-[8px] font-black uppercase hover:bg-indigo-500 shadow-lg shadow-indigo-600/20"><Sparkles size={12} /> AI</button>
        </div>
      </div>

      <div className="bg-slate-50 border-b border-slate-200/60 px-6 py-3 flex items-center gap-4 shrink-0">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest shrink-0 w-16">Subject:</span>
        <input type="text" placeholder="Pulse subject..." className="flex-1 bg-transparent border-none p-0 font-extrabold text-slate-900 focus:ring-0 placeholder:text-slate-200 text-xs" value={subject} onChange={(e) => onSubjectChange(e.target.value)} />
      </div>

      <div className="bg-slate-50/50 border-b border-slate-200/60 flex p-1 gap-1 shrink-0">
        <button onClick={() => setMode('manual')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-[9px] font-black tracking-widest transition-all ${mode === 'manual' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:bg-white/50'}`}><FileText size={12} /> DESIGNER</button>
        <button onClick={() => setMode('html')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-[9px] font-black tracking-widest transition-all ${mode === 'html' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:bg-white/50'}`}><Code size={12} /> SOURCE</button>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 flex flex-col overflow-hidden relative">
           {mode === 'manual' ? (
            <div ref={richRef} contentEditable onInput={handleManualInput} className="flex-1 p-6 lg:p-10 outline-none overflow-y-auto prose max-w-none text-slate-700 font-medium text-sm leading-relaxed no-scrollbar" />
          ) : (
            <textarea value={content} onChange={(e) => onContentChange(e.target.value)} className="flex-1 p-6 lg:p-10 outline-none font-mono text-[10px] text-indigo-100 bg-slate-950 resize-none border-none focus:ring-0 leading-relaxed no-scrollbar" spellCheck={false} />
          )}
        </div>

        <div className={`absolute inset-y-0 right-0 w-64 bg-slate-50 border-l border-slate-200 transform transition-transform duration-300 z-20 ${showTools ? 'translate-x-0 shadow-2xl' : 'translate-x-full'} lg:relative lg:translate-x-0 lg:w-56 lg:block lg:shadow-none`}>
          <div className="p-6 space-y-6 h-full overflow-y-auto no-scrollbar">
             <div>
               <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><AlertTriangle size={12} className="text-rose-500"/> Shield Scan</h4>
               <div className="space-y-2">
                 {spamReport.found.length > 0 ? (
                   spamReport.found.map(word => (
                     <div key={word} className="bg-white border border-rose-100 px-3 py-2 rounded-xl text-[8px] font-black text-slate-700 flex items-center justify-between uppercase shadow-sm">
                       <span className="text-rose-600">"{word}"</span>
                       <ChevronRight size={10} className="text-slate-200"/>
                     </div>
                   ))
                 ) : (
                   <div className="bg-emerald-50/50 border border-emerald-100 px-3 py-3 rounded-xl text-[8px] font-black text-emerald-600 flex items-center gap-2 uppercase shadow-inner"><Info size={12}/> Clean Relay</div>
                 )}
               </div>
             </div>

             <div className="bg-indigo-600 rounded-2xl p-4 text-white space-y-2 shadow-lg shadow-indigo-100">
               <h4 className="text-[8px] font-black uppercase tracking-[0.2em] flex items-center gap-1.5"><RefreshCw size={10}/> Spintax</h4>
               <p className="text-[7px] font-bold text-indigo-100 leading-relaxed uppercase">Use unique variants to avoid filters.</p>
               <div className="bg-black/10 p-2 rounded-lg font-mono text-[7px] text-white italic border border-white/5">
                 "{'{Hey|Hi}'}"
               </div>
             </div>
          </div>
        </div>
      </div>

      {showAiModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[600] flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
             <div className="p-8 border-b flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-4">
                  <div className="bg-indigo-600 p-3 rounded-2xl text-white shadow-xl shadow-indigo-200"><Sparkles size={20} /></div>
                  <h3 className="font-extrabold text-xl text-slate-900 uppercase tracking-tight">AI Composition</h3>
                </div>
                <button onClick={() => setShowAiModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-300 hover:text-slate-900"><X size={24}/></button>
             </div>
             <div className="p-8 space-y-6">
                <textarea autoFocus className="w-full h-40 bg-slate-50 border-none rounded-[24px] p-6 text-sm font-bold text-slate-900 focus:ring-0 placeholder:text-slate-200 transition-all shadow-inner resize-none" placeholder="What are we sending?" value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} />
                <button disabled={isAiLoading || !aiPrompt} onClick={generateWithAi} className="w-full py-5 bg-indigo-600 text-white rounded-[24px] font-black text-sm disabled:opacity-50 flex items-center justify-center gap-3 uppercase tracking-widest shadow-xl shadow-indigo-600/20 active:scale-95 transition-all">{isAiLoading ? 'Synthesizing...' : 'Deploy Content'}</button>
             </div>
          </div>
        </div>
      )}

      {showAuditModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[600] flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
             <div className="p-8 border-b flex justify-between items-center bg-emerald-50/50">
                <div className="flex items-center gap-4">
                  <div className="bg-emerald-600 p-3 rounded-2xl text-white shadow-xl shadow-emerald-200"><ShieldCheck size={20} /></div>
                  <h3 className="font-extrabold text-xl text-slate-900 uppercase tracking-tight">Deliverability Audit</h3>
                </div>
                <button onClick={() => setShowAuditModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-300 hover:text-slate-900"><X size={24}/></button>
             </div>
             <div className="p-8 max-h-[70vh] overflow-y-auto no-scrollbar">
                {isAuditLoading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-4">
                    <RefreshCw className="animate-spin text-emerald-600" size={40} />
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Analyzing Deliverability Vectors...</p>
                  </div>
                ) : (
                  <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed font-medium">
                    {auditResult ? (
                      <div className="whitespace-pre-wrap">{auditResult}</div>
                    ) : (
                      <p>Audit failed to complete.</p>
                    )}
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {showPreview && (
        <div className="fixed inset-0 bg-slate-950/98 backdrop-blur-3xl z-[610] flex items-center justify-center p-6 lg:p-12">
          <div className="bg-white rounded-[40px] w-full max-w-4xl h-full shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-8 py-6 border-b flex items-center justify-between bg-slate-50/80 shrink-0">
               <div className="flex bg-white border border-slate-200 rounded-2xl p-1 shadow-sm">
                <button onClick={() => setPreviewDevice('desktop')} className={`px-6 py-2 rounded-xl flex items-center gap-2 text-[9px] font-black uppercase transition-all ${previewDevice === 'desktop' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}><Monitor size={14} /> Desktop</button>
                <button onClick={() => setPreviewDevice('mobile')} className={`px-6 py-2 rounded-xl flex items-center gap-2 text-[9px] font-black uppercase transition-all ${previewDevice === 'mobile' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}><Smartphone size={14} /> Mobile</button>
               </div>
               <button onClick={() => setShowPreview(false)} className="w-12 h-12 rounded-full bg-slate-950 text-white flex items-center justify-center shadow-xl hover:scale-110 transition-all"><X size={20}/></button>
            </div>
            <div className="flex-1 bg-slate-100/50 flex items-center justify-center p-4 lg:p-12 overflow-hidden">
               <div className={`bg-white shadow-2xl transition-all duration-500 overflow-hidden ${previewDevice === 'mobile' ? 'w-[320px] h-full rounded-[40px] border-[10px] border-slate-950' : 'w-full h-full rounded-[24px]'}`}>
                  <div className="h-full overflow-y-auto p-8 lg:p-16 prose max-w-none text-left no-scrollbar" dangerouslySetInnerHTML={{ __html: spintaxPreview }} />
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Editor;
