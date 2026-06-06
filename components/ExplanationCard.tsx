
import React, { useState, useRef } from 'react';
import { Explanation } from '../types';
import { LANGUAGE_PROFILES } from '../constants';
import { generateSpeech, addWavHeader } from '../services/geminiService';

interface ExplanationCardProps {
  explanation: Explanation;
  onPlayAudio?: (text: string, speed: number) => Promise<AudioBufferSourceNode | undefined>;
}

const ExplanationCard: React.FC<ExplanationCardProps> = ({ explanation, onPlayAudio }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const profile = LANGUAGE_PROFILES.find(p => p.id === explanation.profileId);

  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];

  const handleTogglePlay = async () => {
    if (isPlaying) {
      if (activeSourceRef.current) {
        activeSourceRef.current.stop();
        activeSourceRef.current = null;
      }
      setIsPlaying(false);
      return;
    }

    if (!onPlayAudio) return;
    
    setIsGenerating(true);
    try {
      // We pass the full regional response now that the backend supports 3000 chars
      const source = await onPlayAudio(explanation.regionalResponse, playbackSpeed);
      if (source) {
        activeSourceRef.current = source;
        setIsPlaying(true);
        source.onended = () => {
          setIsPlaying(false);
          activeSourceRef.current = null;
        };
      }
    } catch (err) {
      console.error("Audio playback error", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const base64 = await generateSpeech(explanation.regionalResponse);
      if (base64) {
        const wavUrl = addWavHeader(base64);
        const link = document.createElement('a');
        link.href = wavUrl;
        link.download = `Mentor_Full_${explanation.term.replace(/\s+/g, '_')}.wav`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        // Clean up URL object memory
        setTimeout(() => URL.revokeObjectURL(wavUrl), 1000);
      }
    } catch (err) {
      alert("Full voice download failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const cycleSpeed = () => {
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextIndex = (currentIndex + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIndex]);
  };

  return (
    <div className="glass-card rounded-[32px] overflow-hidden border border-white/10 shadow-2xl animate-in fade-in slide-in-from-bottom-8">
      <div className="p-6 md:p-8 bg-white/5 border-b border-white/5">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex-grow">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center text-sm shadow-inner">
                {profile?.icon}
              </span>
              <span className="text-xs font-black uppercase tracking-[0.2em] text-indigo-400">
                {profile?.name} • Full Narration
              </span>
            </div>
            <h3 className="text-3xl font-black text-white tracking-tight">{explanation.term}</h3>
          </div>

          <div className="flex items-center gap-2 bg-black/40 p-2 rounded-3xl border border-white/5 shadow-2xl">
            <button
              onClick={cycleSpeed}
              className="px-3 py-2 rounded-2xl hover:bg-white/10 text-[10px] font-black text-indigo-400 transition-all border border-transparent"
              title="Change Speed"
            >
              {playbackSpeed}x
            </button>

            <div className="relative group">
              <button
                onClick={handleTogglePlay}
                disabled={isGenerating}
                className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-lg ${
                  isPlaying 
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-500 scale-105 active:scale-95 disabled:opacity-50'
                }`}
              >
                {isGenerating ? (
                  <i className="fa-solid fa-spinner animate-spin text-lg"></i>
                ) : isPlaying ? (
                  <i className="fa-solid fa-pause text-xl"></i>
                ) : (
                  <i className="fa-solid fa-play text-xl translate-x-0.5"></i>
                )}
              </button>
              {isGenerating && (
                <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[9px] font-bold text-indigo-400 whitespace-nowrap animate-pulse">
                  PREPARING VOICE...
                </span>
              )}
            </div>

            <button
              onClick={handleDownload}
              disabled={isGenerating}
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all border border-transparent disabled:opacity-50"
              title="Download Full Explanation"
            >
              <i className="fa-solid fa-file-audio"></i>
            </button>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2">
        <div className="p-6 md:p-8 border-r border-white/5 bg-black/20">
          <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <i className="fa-solid fa-globe text-indigo-500/50"></i> English Version
          </h4>
          <div className="prose prose-invert prose-indigo text-slate-400 text-sm leading-relaxed whitespace-pre-wrap">
            {explanation.englishResponse || "Generating deep explanation..."}
          </div>
        </div>

        <div className="p-6 md:p-8">
          <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <i className="fa-solid fa-language text-indigo-500/50"></i> {profile?.lang} Version
          </h4>
          <div className="prose prose-invert prose-indigo text-white text-lg leading-relaxed tamil-text whitespace-pre-wrap">
            {explanation.regionalResponse || "Generating deep explanation..."}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExplanationCard;
