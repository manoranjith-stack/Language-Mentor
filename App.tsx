
import React, { useState, useEffect, useRef } from 'react';
import { getTechExplanation, generateSpeech, decodeBase64, decodeAudioData, analyzeImage } from './services/geminiService';
import { Explanation } from './types';
import { POPULAR_TERMS, LANGUAGE_PROFILES, LEARNING_GEMS } from './constants';
import ExplanationCard from './components/ExplanationCard';

const App: React.FC = () => {
  const [term, setTerm] = useState('');
  const [history, setHistory] = useState<Explanation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [activeProfileId, setActiveProfileId] = useState('tamil_std');
  const [error, setError] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const playAudio = async (text: string, speed: number = 1) => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') await ctx.resume();

      const base64Audio = await generateSpeech(text);
      if (!base64Audio) throw new Error("Voice generation failed.");

      const buffer = await decodeAudioData(decodeBase64(base64Audio), ctx);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = speed;
      source.connect(ctx.destination);
      source.start();
      
      return source;
    } catch (e: any) {
      console.error("Audio error:", e);
      setError("Voice explanation failed: " + (e.message || "Unknown error"));
      return undefined;
    }
  };

  const processTerm = async (inputTerm: string) => {
    if (!inputTerm.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const { english, regional } = await getTechExplanation(inputTerm, activeProfileId);
      const item: Explanation = {
        id: crypto.randomUUID(),
        term: inputTerm,
        englishResponse: english,
        regionalResponse: regional,
        timestamp: Date.now(),
        profileId: activeProfileId
      };
      setHistory(prev => [item, ...prev]);
      setTerm('');
      
      // Small delay to ensure render then scroll
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const { english, regional } = await analyzeImage(base64, activeProfileId);
        const item: Explanation = {
          id: crypto.randomUUID(),
          term: "Image Subject",
          englishResponse: english,
          regionalResponse: regional,
          timestamp: Date.now(),
          profileId: activeProfileId
        };
        setHistory(prev => [item, ...prev]);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setError("Failed to process image.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.onstart = () => setIsListening(true);
      rec.onend = () => setIsListening(false);
      rec.onresult = (e: any) => {
        const t = e.results[0][0].transcript;
        setTerm(t);
        processTerm(t);
      };
      recognitionRef.current = rec;
    }
  }, [activeProfileId]);

  return (
    <div className="min-h-screen pb-20 overflow-x-hidden selection:bg-indigo-500 selection:text-white">
      <div className="fixed top-[-5%] left-[-5%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full -z-10 animate-pulse"></div>
      <div className="fixed bottom-[-5%] right-[-5%] w-[40%] h-[40%] bg-pink-600/10 blur-[120px] rounded-full -z-10 animate-pulse"></div>

      <header className="px-6 pt-16 pb-12 text-center max-w-5xl mx-auto">
        <h1 className="text-6xl md:text-8xl font-black mb-6 tracking-tighter text-white">
          Language <span className="text-transparent bg-clip-text mentor-gradient">Mentor</span>
        </h1>
        <p className="text-xl text-slate-400 font-medium max-w-3xl mx-auto leading-relaxed">
          The ultimate technical companion for India. Master concepts in English 
          and your mother tongue with cultural clarity.
        </p>
      </header>

      <main className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 space-y-6">
          <div className="glass-card rounded-[32px] p-6 border border-white/10 shadow-xl">
            <h3 className="text-sm font-black text-indigo-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <i className="fa-solid fa-lightbulb"></i> Learning Gems
            </h3>
            <div className="space-y-6">
              {LEARNING_GEMS.map(gem => (
                <div key={gem.id} className="group cursor-default">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl group-hover:scale-125 transition-transform duration-300">{gem.icon}</span>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-tighter">{gem.tag}</span>
                  </div>
                  <h4 className="text-white font-bold mb-1 group-hover:text-indigo-300 transition-colors">{gem.title}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">{gem.description}</p>
                </div>
              ))}
            </div>
          </div>
          
          <div className="glass-card rounded-[32px] p-6 border border-white/10 bg-indigo-500/5">
            <h3 className="text-xs font-black text-white uppercase tracking-widest mb-4">Pro Note-Taking</h3>
            <ul className="space-y-3 text-xs text-slate-400">
              <li className="flex gap-2">
                <i className="fa-solid fa-check text-indigo-500"></i>
                <span>Use local analogies for complex logic flow.</span>
              </li>
              <li className="flex gap-2">
                <i className="fa-solid fa-check text-indigo-500"></i>
                <span>Download explanations to listen offline anytime.</span>
              </li>
              <li className="flex gap-2">
                <i className="fa-solid fa-check text-indigo-500"></i>
                <span>Try different speeds (0.5x to 2x) for better grasping.</span>
              </li>
            </ul>
          </div>
        </aside>

        <div className="lg:col-span-3 space-y-10">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-black text-slate-500 uppercase tracking-widest px-4">
              <i className="fa-solid fa-sliders"></i> Choose Your Mentor Style
            </div>
            <div className="flex overflow-x-auto pb-4 gap-3 no-scrollbar scroll-smooth">
              {LANGUAGE_PROFILES.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { setActiveProfileId(p.id); setError(null); }}
                  className={`flex-shrink-0 px-6 py-4 rounded-[24px] font-bold transition-all flex items-center gap-3 border ${
                    activeProfileId === p.id 
                      ? 'mentor-gradient text-white border-transparent shadow-xl shadow-indigo-500/20 scale-105' 
                      : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <span className="text-2xl">{p.icon}</span>
                  <span className="whitespace-nowrap">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-[48px] p-6 md:p-10 shadow-2xl relative overflow-hidden group border border-white/20">
            <div className="shimmer absolute inset-0 opacity-10 group-hover:opacity-20 pointer-events-none"></div>
            
            <div className="relative z-10 space-y-8">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-grow relative">
                  <input
                    type="text"
                    placeholder="Explain a tech term... (e.g. Metaverse)"
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && processTerm(term)}
                    className="w-full bg-black/40 border border-white/10 rounded-[32px] py-6 pl-8 pr-16 text-xl font-bold focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 outline-none transition-all text-white placeholder:text-slate-600 shadow-inner"
                  />
                  <button
                    onClick={() => recognitionRef.current?.start()}
                    className={`absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                      isListening ? 'bg-red-500 animate-pulse text-white' : 'text-slate-500 hover:text-white'
                    }`}
                  >
                    <i className="fa-solid fa-microphone text-lg"></i>
                  </button>
                </div>
                <button
                  onClick={() => processTerm(term)}
                  disabled={isLoading || !term}
                  className="px-12 py-6 mentor-gradient text-white font-black rounded-[32px] shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 text-lg"
                >
                  {isLoading ? <i className="fa-solid fa-spinner animate-spin"></i> : "Ask Mentor"}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-white font-bold flex items-center gap-3 hover:bg-indigo-500/20 transition-all"
                >
                  <i className="fa-solid fa-camera text-indigo-400"></i> Photo Scan
                </button>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                <div className="h-6 w-px bg-white/10 hidden md:block"></div>
                {POPULAR_TERMS.slice(0, 4).map(t => (
                  <button 
                    key={t}
                    onClick={() => processTerm(t)}
                    className="text-xs font-black text-slate-500 hover:text-indigo-400 uppercase tracking-widest transition-colors"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-6 bg-red-500/10 border border-red-500/20 text-red-400 rounded-[32px] flex items-center gap-4 animate-in slide-in-from-top-4">
              <i className="fa-solid fa-circle-exclamation text-xl"></i>
              <span className="font-bold">{error}</span>
            </div>
          )}

          <div className="space-y-12">
            {history.length > 0 ? (
              history.map((item, idx) => (
                <div key={item.id} ref={idx === 0 ? scrollRef : null}>
                  <ExplanationCard explanation={item} onPlayAudio={playAudio} />
                </div>
              ))
            ) : !isLoading && (
              <div className="text-center py-40 opacity-10">
                <i className="fa-solid fa-microchip text-9xl mb-6"></i>
                <p className="text-3xl font-black italic">Choose a mentor and start asking...</p>
              </div>
            )}

            {isLoading && (
              <div className="flex flex-col items-center justify-center py-40 gap-8">
                <div className="w-20 h-20 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                <p className="text-indigo-400 font-black text-2xl animate-pulse">Consulting the Elders...</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
