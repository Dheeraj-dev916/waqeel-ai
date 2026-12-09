import { useState, useRef, useEffect } from "react";
import { 
  Scale, 
  MessageSquare, 
  FileText, 
  BookOpen, 
  Mic, 
  Send, 
  Download, 
  Loader2,
  Copy,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { generateLegalDocument, getLegalAdvice } from "./services/geminiService";

// --- Components ---

const AILawyer = () => {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Assalam-o-Alaikum! I am your AI Waqeel. How can I assist you with Pakistani law today?', urdu: 'اسلام علیکم! میں آپ کا اے آئی وکیل ہوں۔ آج میں پاکستانی قانون کے بارے میں آپ کی کیا مدد کر سکتا ہوں؟' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [copyStatus, setCopyStatus] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Voice Recognition Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'ur-PK';

      recognitionRef.current.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setInput(currentTranscript);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      if (input.trim()) handleSendMessage();
    } else {
      setInput('');
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopyStatus(idx);
    setTimeout(() => setCopyStatus(null), 2000);
  };

  const categories = [
    { name: 'Kiraya', urdu: 'کرایہ', icon: '🏠' },
    { name: 'NADRA', urdu: 'نادرا', icon: '🪪' },
    { name: 'Consumer', urdu: 'صارفین', icon: '🛒' },
    { name: 'Family Law', urdu: 'فیملی لا', icon: '👨‍👩‍👧' },
    { name: 'Employment', urdu: 'روزگار', icon: '💼' },
    { name: 'FIR / Police', urdu: 'پولیس', icon: '🚔' }
  ];

  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const handleCategoryClick = (catName: string) => {
    setActiveCategory(catName);
    setInput(`${catName} ke mutaliq sawal hai...`);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage, urdu: '' }]);
    setIsLoading(true);

    const history = messages.map(msg => ({
      role: (msg.role === 'ai' ? 'model' : 'user') as 'user' | 'model',
      parts: [{ text: msg.text + (msg.urdu ? `\n\n${msg.urdu}` : '') }]
    }));

    const result = await getLegalAdvice(userMessage, history);

    setIsLoading(true);
    // Add a small artificial delay for realism if needed, but Gemini is fast
    setIsLoading(false);
    if (result.error) {
      setMessages(prev => [...prev, { role: 'ai', text: '', urdu: result.error || 'Unknown error' }]);
    } else {
      setMessages(prev => [...prev, { role: 'ai', text: result.text || '', urdu: '' }]);
    }
  };

  return (
    <div className="chat-page">
      <div className="category-pills no-scrollbar">
        {categories.map((cat) => (
          <button 
            key={cat.name} 
            className={`pill ${activeCategory === cat.name ? 'active' : ''}`}
            onClick={() => handleCategoryClick(cat.name)}
          >
            {cat.icon} {cat.name}
          </button>
        ))}
      </div>

      <div className="messages-area">
        {messages.map((msg, idx) => (
          <div key={idx} className={msg.role === 'user' ? 'msg-user' : 'msg-ai'}>
            <div className={`avatar shadow-sm ${msg.role === 'user' ? 'bg-[#c9954a]' : 'bg-[#0f4c35] text-white'}`}>
              {msg.role === 'user' ? '👤' : '⚖️'}
            </div>
            <div className="bubble relative group">
              {msg.text && <div className="whitespace-pre-wrap">{msg.text}</div>}
              {msg.urdu && (
                <div className={`urdu text-lg leading-relaxed text-right font-medium ${msg.text ? 'mt-3 pt-3 border-t border-[#0f4c35]/10' : ''}`}>
                  {msg.urdu}
                </div>
              )}
              {msg.role === 'ai' && (
                <button 
                  onClick={() => handleCopy(`${msg.text}\n\n${msg.urdu}`, idx)}
                  className="absolute -right-10 top-0 p-2 text-[#c9954a]/40 hover:text-[#c9954a] opacity-0 group-hover:opacity-100 transition-all"
                >
                  {copyStatus === idx ? <CheckCircle2 size={14} className="text-green-600" /> : <Copy size={14} />}
                </button>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="msg-ai">
            <div className="avatar bg-[#0f4c35] text-white">⚖️</div>
            <div className="bubble">
              <div className="loading-dots">
                <span></span><span></span><span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="input-area">
        <div className="max-w-4xl mx-auto w-full">
          <form 
            className="input-box-container"
            onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
          >
            <button 
              type="button" 
              onClick={toggleListening}
              className={`mic-btn ${isListening ? 'recording' : ''}`}
            >
              <Mic size={18} />
            </button>
            <textarea 
              className="textarea-input"
              placeholder="Case details btaein... اپنے قانونی مسئلہ کے بارے میں بتائیں"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              disabled={isLoading}
            />
            <button 
              type="submit"
              disabled={isLoading || !input.trim()}
              className="send-btn"
            >
              <Send size={16} />
            </button>
          </form>
          <div className="flex justify-between items-center px-4 mt-2">
            <span className={`text-[8px] font-black uppercase text-slate-400 tracking-widest`}>
              Characters: {input.length}
            </span>
            <span className="text-[8px] font-black uppercase text-slate-300 tracking-widest">
              Waqeel AI Professional V1.0
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const DocumentGenerator = () => {
  const [formData, setFormData] = useState({
    type: "Rent Agreement (کرایہ نامہ)",
    party1: "",
    party2: "",
    city: "",
    description: ""
  });
  const [generatedDoc, setGeneratedDoc] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!formData.party1 || !formData.party2 || !formData.city || !formData.description) {
      setError("Please fill all fields to generate.");
      return;
    }
    setError("");
    setIsGenerating(true);
    const result = await generateLegalDocument(formData);
    setIsGenerating(false);
    if (result.error) {
      setError(result.error);
    } else {
      setGeneratedDoc(result.text || "");
    }
  };

  const handleDownload = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Legal Document - Waqeel AI</title>
          <style>
            body { font-family: serif; padding: 50px; line-height: 1.6; color: #0f4c35; }
            .header { text-align: center; border-bottom: 2px solid #c9954a; padding-bottom: 20px; margin-bottom: 40px; }
            .urdu { direction: rtl; }
            pre { white-space: pre-wrap; font-family: serif; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Legal Draft</h1>
            <p>Waqeel AI Professional Formatting</p>
          </div>
          <pre>${generatedDoc}</pre>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="doc-gen-page">
      <div className="left-panel shadow-sm">
        <h3 className="font-serif font-bold text-lg mb-2">Create Document</h3>
        
        <div className="form-group">
          <label className="form-label">Document Type</label>
          <select 
            className="form-input"
            value={formData.type}
            onChange={(e) => setFormData({...formData, type: e.target.value})}
          >
            <option>Rent Agreement (کرایہ نامہ)</option>
            <option>Legal Notice (قانونی نوٹس)</option>
            <option>Affidavit (بیان حلفی)</option>
            <option>Power of Attorney (مختیار نامہ)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Party 1 Name</label>
          <input 
            type="text" 
            className="form-input"
            placeholder="Full Name"
            value={formData.party1}
            onChange={(e) => setFormData({...formData, party1: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Party 2 Name</label>
          <input 
            type="text" 
            className="form-input"
            placeholder="Full Name"
            value={formData.party2}
            onChange={(e) => setFormData({...formData, party2: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label className="form-label">City</label>
          <input 
            type="text" 
            className="form-input"
            placeholder="e.g. Lahore"
            value={formData.city}
            onChange={(e) => setFormData({...formData, city: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Description / Matters</label>
          <textarea 
            className="form-input min-h-[100px] resize-none"
            placeholder="Key terms or situation..."
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
          />
        </div>

        {error && <p className="text-red-500 text-[10px] font-bold italic">{error}</p>}

        <button 
          className="generate-btn shadow-lg"
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? "Generating..." : "Generate Draft"}
        </button>
      </div>

      <div className="right-panel shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-serif font-bold text-lg">Document Preview</h3>
          {generatedDoc && (
            <button 
              onClick={handleDownload}
              className="bg-[#c9954a] text-white px-4 py-2 rounded-lg text-[13px] font-bold hover:shadow-lg transition-all"
            >
              Download PDF
            </button>
          )}
        </div>
        {!generatedDoc ? (
          <div className="flex-1 flex items-center justify-center text-slate-400 italic text-sm bg-[#faf8f4] border border-[#0f4c35]/10 rounded-xl">
            Generate a document to preview it here
          </div>
        ) : (
          <div className="doc-preview-area">
            {generatedDoc}
          </div>
        )}
      </div>
    </div>
  );
};

const KnowYourRights = () => {
  const laws = [
    {
      title: "Tenancy Rights",
      urdu: "کرایہ داروں کے حقوق",
      icon: "🏠",
      law: "Rent Restriction Ordinance 1959",
      rights: [
        "Kiraya barhaney ki aik had hai, landlord marzi se nahi barha sakta.",
        "Bijli, gas aur pani band karna sakht jurm hai.",
        "Security deposit wapsi ka pura haq hai agreement khatam hone par.",
        "Zaroori marammat (Essential repairs) Landlord ki zimadari hai."
      ]
    },
    {
      title: "NADRA Rights",
      urdu: "نادرا کے حقوق",
      icon: "🪪",
      law: "NADRA Ordinance 2000",
      rights: [
        "Identity Card (CNIC) har Pakistani ka bunyadi haq hai.",
        "Galat data (Wrong age/spelling) durust karwana aapka haq hai.",
        "Form-B bachon ki identity ke liye lazmi aur standard time pe free hai.",
        "Data ki hifazat (Privacy) NADRA ki qanooni zimadari hai."
      ]
    },
    {
      title: "Consumer Rights",
      urdu: "صارفین کے حقوق",
      icon: "🛒",
      law: "Consumer Protection Act 2019",
      rights: [
        "Har khareedari pe raseed (receipt) lena aapka bunyadi haq hai.",
        "Galat ishtihar (Fake ads) pe company ke khilaf action liya ja sakta hai.",
        "Expiry date ke baghair ya expired product bechna bara jurm hai.",
        "Service (like repair) sahi na hone pe bhi claim kiya ja sakta hai."
      ]
    },
    {
      title: "Family Law",
      urdu: "فیملی لا",
      icon: "👨‍👩‍👧",
      law: "Muslim Family Laws Ordinance 1961",
      rights: [
        "Biwi ka nan-nafqa (Maintenance) shohar ki qanooni zimadari hai.",
        "Meher (Dower) ki raqam foran ya jab manga jaye dena lazmi hai.",
        "Talaq ke liye Union Council mein notice dena legal recognition ke liye zaroori hai.",
        "Nikah Nama ke tamam khano (columns) ko pur karna dulhan ka haq hai."
      ]
    },
    {
      title: "Employment Rights",
      urdu: "کام کی جگہ کے حقوق",
      icon: "💼",
      law: "Industrial Relations Act 2012",
      rights: [
        "Job se nikalne (Termination) pe 1 mah ki salary ya notice zaroori hai.",
        "Overtime ke liye double rate (2x) ujrat milna lazmi hai.",
        "Khawatin ko maternity leave (with pay) milna bunyadi haq hai.",
        "Workplace pe Safety aur hygienic mahool dena company ki zimadari hai."
      ]
    },
    {
      title: "Police & FIR",
      urdu: "پولیس اور ایف آئی آر",
      icon: "🚔",
      law: "CrPC Section 154",
      rights: [
        "FIR ki copy muft (Free of cost) lena aapka qanooni haq hai.",
        "Baghair warrant ke sirf sangeen (cognizable) cases mein arrest ho sakti hai.",
        "Hawalat mein mar-peet (Torture) karna sakht jurm aur mana hai.",
        "Khawatin ko sirf female police officer hi arrest aur search kar sakti hai."
      ]
    }
  ];

  return (
    <div className="rights-page no-scrollbar">
      <div className="mb-8">
        <h2 className="font-serif font-bold text-2xl text-[#0f4c35]">Know Your Rights</h2>
        <p className="text-[#6b6b6b] text-sm mt-1">اپنے قانونی حقوق جانیں</p>
      </div>

      <div className="rights-grid">
        {laws.map((l, i) => (
          <div key={i} className="rights-card">
            <div className="card-header">
              <span className="text-3xl">{l.icon}</span>
              <div className="flex flex-col">
                <span className="text-[15px] font-bold">{l.title}</span>
                <span className="text-xs text-[#6b6b6b] urdu">{l.urdu}</span>
              </div>
            </div>
            <div className="card-body">
              {l.rights.map((r, ri) => (
                <div key={ri} className="right-point border-t border-legal-green/5 pt-3 first:border-0 first:pt-0">
                  <div className="dot" />
                  <span>{r}</span>
                </div>
              ))}
              <div className="law-tag mt-4">
                {l.law}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- Main Layout ---

export default function App() {
  const [activeTab, setActiveTab] = useState('lawyer');

  const navItems = [
    { id: 'lawyer', icon: MessageSquare, label: 'AI Lawyer', urdu: 'اے آئی وکیل' },
    { id: 'generator', icon: FileText, label: 'Document Generator', urdu: 'دستاویزات' },
    { id: 'rights', icon: BookOpen, label: 'Know Your Rights', urdu: 'اپنے حقوق' },
  ];

  const getPageTitle = () => {
    const item = navItems.find(n => n.id === activeTab);
    return item ? { en: item.label, ur: item.urdu } : { en: '', ur: '' };
  };

  const titles = getPageTitle();

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar shadow-2xl">
        <div className="flex flex-col h-full">
          <div className="sidebar-logo-area">
            <div className="flex items-center gap-3">
               <span className="text-2xl">⚖️</span>
               <div>
                 <h1 className="text-white font-serif font-bold text-[22px] leading-none">Waqeel AI</h1>
                 <p className="text-white/60 text-[11px] mt-1 font-medium italic">آپ کا قانونی مددگار</p>
               </div>
            </div>
            <div className="mt-6 inline-block bg-[#c9954a] px-3 py-1 rounded-md text-[10px] text-white font-black tracking-widest">
               AI SEEKHO 2026
            </div>
          </div>

          <nav className="nav-container no-scrollbar">
            {navItems.map((item) => (
              <button 
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              >
                <item.icon className="icon" size={20} />
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold">{item.label}</span>
                  <span className="text-[10px] urdu opacity-70 font-medium">{item.urdu}</span>
                </div>
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            <div className="helpline-card">
              <p className="text-[#c9954a] text-[9px] font-black tracking-widest uppercase mb-1">24/7 Helpline</p>
              <p className="text-white text-lg font-bold">0800-WAQEEL</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="top-bar">
          <div className="flex flex-col">
            <h2 className="font-serif font-bold text-lg leading-none">{titles.en}</h2>
            <p className="text-[11px] text-[#6b6b6b] italic urdu mt-1">{titles.ur}</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 rounded-full border border-green-100 text-[10px] font-black tracking-widest">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            LIVE ADVISOR
          </div>
        </header>

        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="h-full w-full"
            >
              {activeTab === 'lawyer' && <AILawyer />}
              {activeTab === 'generator' && <DocumentGenerator />}
              {activeTab === 'rights' && <KnowYourRights />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
