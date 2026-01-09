
import React, { useState, useRef, useEffect } from 'react';
import { 
  Bold, 
  Italic, 
  Underline, 
  Strikethrough,
  Link as LinkIcon, 
  Code, 
  Type, 
  Upload, 
  Sparkles,
  X,
  Zap,
  Save,
  ChevronDown,
  Trash2,
  FolderOpen,
  Eye,
  Monitor,
  Smartphone,
  AlignCenter,
  AlignLeft,
  AlignRight,
  RefreshCw,
  FileText
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { EditorMode, EmailTemplate } from '../types';

interface EditorProps {
  subject: string;
  content: string;
  onSubjectChange: (val: string) => void;
  onContentChange: (val: string) => void;
  onTestSend?: () => void;
  stepLabel?: string;
}

const FormatButton = ({ onClick, icon, title }: { onClick: () => void; icon: React.ReactNode; title: string }) => (
  <button 
    onClick={(e) => { e.preventDefault(); onClick(); }}
    title={title}
    className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all active:scale-90"
  >
    {icon}
  </button>
);

const Editor: React.FC<EditorProps> = ({ subject, content, onSubjectChange, onContentChange, onTestSend, stepLabel }) => {
  const [mode, setMode] = useState<EditorMode>('manual');
  const [showAiModal, setShowAiModal] = useState(false);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  
  const [templates, setTemplates] = useState<EmailTemplate[]>(() => {
    const saved = localStorage.getItem('gm_templates');
    return saved ? JSON.parse(saved) : [];
  });
  
  const richRef = useRef<HTMLDivElement>(null);
  const lastKnownContent = useRef<string>(content);

  useEffect(() => {
    localStorage.setItem('gm_templates', JSON.stringify(templates));
  }, [templates]);

  useEffect(() => {
    if (richRef.current && mode === 'manual') {
      if (content !== richRef.current.innerHTML && document.activeElement !== richRef.current) {
        richRef.current.innerHTML = content;
        lastKnownContent.current = content;
      }
    }
  }, [content, mode]);

  const handleManualInput = (e: React.FormEvent<HTMLDivElement>) => {
    const newHtml = e.currentTarget.innerHTML;
    lastKnownContent.current = newHtml;
    onContentChange(newHtml);
  };

  const execCommand = (command: string, value?: string) => {
    richRef.current?.focus();
    document.execCommand(command, false, value);
    if (richRef.current) {
      const newHtml = richRef.current.innerHTML;
      lastKnownContent.current = newHtml;
      onContentChange(newHtml);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (richRef.current) richRef.current.innerHTML = text;
        lastKnownContent.current = text;
        onContentChange(text);
        setMode('html');
      };
      reader.readAsText(file);
    }
  };

  const saveTemplate = () => {
    const name = prompt("Enter template name:");
    if (!name) return;
    const newTemplate: EmailTemplate = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      content,
      timestamp: Date.now()
    };
    setTemplates([newTemplate, ...templates]);
  };

  const loadTemplate = (t: EmailTemplate) => {
    if (confirm(`Apply "${t.name}"?`)) {
      if (richRef.current) richRef.current.innerHTML = t.content;
      lastKnownContent.current = t.content;
      onContentChange(t.content);
      setShowTemplateMenu(false);
    }
  };

  const generateWithAi = async () => {
    if (!aiPrompt) return;
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Write a high-converting, professional email body based on: ${aiPrompt}. 
        Return ONLY raw HTML code without any markdown wrapper or backticks. 
        Target step: ${stepLabel}. Use {{name}} as a placeholder for the recipient's name.`,
      });
      const aiContent = response.text?.trim() || '';
      if (richRef.current) richRef.current.innerHTML = aiContent;
      lastKnownContent.current = aiContent;
      onContentChange(aiContent);
      setShowAiModal(false);
      setAiPrompt('');
      setMode('manual');
    } catch (error) {
      alert("AI Assistant error. Check your API key.");
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-[40px] shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[850px] transition-all animate-in fade-in zoom-in-95 duration-500">
      {/* Editor Header */}
      <div className="bg-slate-900 px-8 py-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-indigo-600 p-2.5 rounded-2xl text-white shadow-xl shadow-indigo-900/40">
            <Type size={20} />
          </div>
          <div>
            <h3 className="font-black text-white uppercase tracking-tight text-sm">Sequence Architect</h3>
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mt-0.5">{stepLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowPreview(true)} className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 text-slate-300 rounded-xl text-[10px] font-black hover:text-white transition-all border border-slate-700 uppercase tracking-widest">
            <Eye size={14} /> Live View
          </button>
          <button onClick={() => setShowAiModal(true)} className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-500/20 uppercase tracking-widest">
            <Sparkles size={14} /> AI Composition
          </button>
        </div>
      </div>

      {/* Subject Line Entry */}
      <div className="bg-slate-50 border-b border-slate-200 px-10 py-5 flex items-center gap-6 shrink-0">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest shrink-0 w-24">Thread Subject:</span>
        <input 
          type="text" 
          placeholder="Enter a compelling subject line..." 
          className="flex-1 bg-transparent border-none p-0 font-black text-slate-900 focus:ring-0 placeholder:text-slate-300 text-base"
          value={subject}
          onChange={(e) => onSubjectChange(e.target.value)}
        />
      </div>

      {/* Mode Switcher - The "One Box" Tabs */}
      <div className="bg-slate-50 border-b border-slate-200 flex p-2 gap-2 shrink-0">
        <button onClick={() => setMode('manual')} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black tracking-widest transition-all ${mode === 'manual' ? 'bg-white text-indigo-600 shadow-lg ring-1 ring-slate-100' : 'text-slate-400 hover:bg-white/50'}`}>
          <FileText size={14} /> VISUAL DESIGNER
        </button>
        <button onClick={() => setMode('html')} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black tracking-widest transition-all ${mode === 'html' ? 'bg-white text-indigo-600 shadow-lg ring-1 ring-slate-100' : 'text-slate-400 hover:bg-white/50'}`}>
          <Code size={14} /> SOURCE EDITOR
        </button>
        <label className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black tracking-widest transition-all text-slate-400 hover:bg-white/50 cursor-pointer">
          <Upload size={14} /> IMPORT HTML/TXT
          <input type="file" className="hidden" accept=".html,.txt" onChange={handleFileUpload} />
        </label>
      </div>

      {/* Formatting Toolbar */}
      <div className="bg-white px-8 py-3 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-1">
          <FormatButton onClick={() => execCommand('bold')} icon={<Bold size={18} />} title="Bold" />
          <FormatButton onClick={() => execCommand('italic')} icon={<Italic size={18} />} title="Italic" />
          <FormatButton onClick={() => execCommand('underline')} icon={<Underline size={18} />} title="Underline" />
          <FormatButton onClick={() => execCommand('strikeThrough')} icon={<Strikethrough size={18} />} title="Strike" />
          <div className="w-px h-6 bg-slate-100 mx-3" />
          <FormatButton onClick={() => execCommand('justifyLeft')} icon={<AlignLeft size={18} />} title="Left" />
          <FormatButton onClick={() => execCommand('justifyCenter')} icon={<AlignCenter size={18} />} title="Center" />
          <FormatButton onClick={() => execCommand('justifyRight')} icon={<AlignRight size={18} />} title="Right" />
          <div className="w-px h-6 bg-slate-100 mx-3" />
          <FormatButton onClick={() => {
            const url = prompt('Enter Destination URL:');
            if(url) execCommand('createLink', url);
          }} icon={<LinkIcon size={18} />} title="Add Link" />
          
          <div className="flex items-center ml-6 gap-3">
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Typeface:</span>
            <select 
              onChange={(e) => execCommand('fontName', e.target.value)}
              className="bg-slate-50 border-none text-[10px] font-black text-slate-500 rounded-xl px-4 py-2.5 focus:ring-0 cursor-pointer uppercase tracking-widest"
            >
              <option value="Inter">Inter</option>
              <option value="Arial">Arial</option>
              <option value="Georgia">Georgia</option>
              <option value="Courier New">Courier</option>
            </select>
          </div>

          <div className="flex items-center ml-3 gap-3">
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Scale:</span>
            <select 
              onChange={(e) => execCommand('fontSize', e.target.value)}
              className="bg-slate-50 border-none text-[10px] font-black text-slate-500 rounded-xl px-4 py-2.5 focus:ring-0 cursor-pointer uppercase tracking-widest"
            >
              <option value="1">Small</option>
              <option value="3" selected>Normal</option>
              <option value="5">Large</option>
              <option value="7">Huge</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={() => setShowTemplateMenu(!showTemplateMenu)} className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all relative">
            <FolderOpen size={16} /> My Stacks
            {showTemplateMenu && (
              <div className="absolute top-full right-0 mt-3 w-64 bg-white rounded-3xl shadow-2xl border border-slate-200 z-[100] overflow-hidden">
                <button onClick={saveTemplate} className="w-full text-left px-5 py-4 text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:bg-indigo-50 border-b border-slate-100 flex items-center gap-2">
                  <Save size={14} /> Cache Selection
                </button>
                <div className="max-h-60 overflow-y-auto">
                  {templates.length === 0 ? (
                    <div className="p-6 text-center text-[10px] font-bold text-slate-300 uppercase">Archive Empty</div>
                  ) : (
                    templates.map(t => (
                      <div key={t.id} className="flex items-center justify-between p-5 hover:bg-slate-50 group border-b border-slate-50 last:border-0">
                        <button onClick={() => loadTemplate(t)} className="flex-1 text-left text-xs font-bold text-slate-700 truncate mr-3">{t.name}</button>
                        <button onClick={() => setTemplates(templates.filter(x => x.id !== t.id))} className="text-slate-200 hover:text-red-500 transition-colors"><Trash2 size={14}/></button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Editor Content Area */}
      <div className="flex-1 overflow-hidden relative flex flex-col bg-white">
        {mode === 'manual' ? (
          <div 
            ref={richRef}
            contentEditable
            onInput={handleManualInput}
            className="flex-1 p-12 outline-none overflow-y-auto prose max-w-none text-slate-700 font-medium text-lg leading-relaxed text-left"
            style={{ minHeight: '100%', direction: 'ltr' }}
          />
        ) : (
          <textarea
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
            className="flex-1 p-12 outline-none font-mono text-xs text-indigo-900 bg-slate-900 resize-none border-none focus:ring-0 leading-relaxed no-scrollbar"
            spellCheck={false}
          />
        )}
      </div>

      {/* AI Strategist Modal */}
      {showAiModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[200] flex items-center justify-center p-6">
          <div className="bg-white rounded-[48px] w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border border-white/20">
             <div className="p-10 border-b border-slate-100 flex justify-between items-center bg-indigo-50/40">
                <div className="flex items-center gap-4">
                  <div className="bg-indigo-600 p-3 rounded-2xl text-white shadow-xl">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h3 className="font-black text-2xl text-slate-900 uppercase tracking-tight">AI Content Strategist</h3>
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mt-1">Generating step-aware copy</p>
                  </div>
                </div>
                <button onClick={() => setShowAiModal(false)} className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-slate-400 hover:text-slate-600 shadow-sm border border-slate-100 transition-all active:scale-90"><X size={28}/></button>
             </div>
             <div className="p-10 space-y-8">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Composition Goal</label>
                  <textarea 
                    autoFocus
                    className="w-full h-44 bg-slate-50 border-2 border-slate-100 rounded-[32px] p-8 text-sm font-bold text-indigo-950 focus:border-indigo-600 focus:ring-0 transition-all placeholder:text-slate-300 shadow-inner"
                    placeholder="Briefly describe what this email should achieve..."
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                  />
                </div>
                <button 
                  disabled={isAiLoading || !aiPrompt}
                  onClick={generateWithAi}
                  className="w-full py-6 bg-indigo-600 text-white rounded-[28px] font-black text-base hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-200 disabled:opacity-50 flex items-center justify-center gap-4 uppercase tracking-widest active:scale-95"
                >
                  {isAiLoading ? <RefreshCw className="animate-spin" size={24} /> : <Zap size={24} />}
                  {isAiLoading ? 'Synthesizing Content...' : 'Inject Intelligent Copy'}
                </button>
             </div>
          </div>
        </div>
      )}

      {/* Preview Overlay */}
      {showPreview && (
        <div className="fixed inset-0 bg-slate-950/98 backdrop-blur-3xl z-[210] flex items-center justify-center p-12">
          <div className="bg-white rounded-[64px] w-full max-w-6xl h-full shadow-2xl flex flex-col overflow-hidden border border-white/20">
            <div className="px-12 py-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
               <div className="flex items-center gap-6">
                  <div className="flex bg-white border border-slate-200 rounded-2xl p-1 shadow-sm">
                    <button onClick={() => setPreviewDevice('desktop')} className={`px-6 py-3 rounded-xl flex items-center gap-3 text-[10px] font-black uppercase transition-all ${previewDevice === 'desktop' ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-400 hover:bg-slate-50'}`}>
                      <Monitor size={16} /> Desktop
                    </button>
                    <button onClick={() => setPreviewDevice('mobile')} className={`px-6 py-3 rounded-xl flex items-center gap-3 text-[10px] font-black uppercase transition-all ${previewDevice === 'mobile' ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-400 hover:bg-slate-50'}`}>
                      <Smartphone size={16} /> Mobile
                    </button>
                  </div>
                  <div className="h-10 w-px bg-slate-200 mx-2" />
                  <div>
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Inbox Context</p>
                    <p className="text-base font-black text-slate-900">{subject || '(No Subject Line)'}</p>
                  </div>
               </div>
               <button onClick={() => setShowPreview(false)} className="w-14 h-14 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-2xl hover:scale-110 transition-all active:scale-90"><X size={28}/></button>
            </div>
            <div className="flex-1 bg-slate-100 flex items-center justify-center p-16 overflow-hidden">
               <div className={`bg-white shadow-2xl transition-all duration-700 overflow-hidden ${previewDevice === 'mobile' ? 'w-[400px] h-[750px] rounded-[70px] border-[14px] border-slate-950 shadow-indigo-900/20' : 'w-full h-full rounded-3xl'}`}>
                  <div className="h-full overflow-y-auto no-scrollbar">
                    <div 
                      dangerouslySetInnerHTML={{ __html: content }} 
                      className="p-16 prose prose-indigo max-w-none text-left"
                      style={{ direction: 'ltr' }}
                    />
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Dispatch Actions */}
      <div className="bg-slate-50 px-10 py-6 border-t border-slate-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="px-5 py-2.5 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black border border-indigo-100 uppercase tracking-widest">
            Ready to Dispatch
          </div>
        </div>
        <button onClick={onTestSend} className="flex items-center gap-4 px-10 py-4 bg-slate-900 text-white rounded-[24px] text-[11px] font-black hover:bg-black transition-all shadow-2xl shadow-slate-200 uppercase tracking-widest active:scale-95 group">
          <Zap size={18} className="group-hover:animate-pulse text-indigo-400" /> Dispatch Verification Test
        </button>
      </div>
    </div>
  );
};

export default Editor;
