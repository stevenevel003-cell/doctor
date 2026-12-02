import React from 'react';
import { X, Mic, Volume2, Sparkles, AlertCircle } from 'lucide-react';

interface VoiceOverlayProps {
  isActive: boolean;
  onClose: () => void;
  userTranscription: string;
  aiTranscription: string;
  errorMessage?: string | null;
}

const VoiceOverlay: React.FC<VoiceOverlayProps> = ({ 
  isActive, 
  onClose, 
  userTranscription, 
  aiTranscription,
  errorMessage
}) => {
  if (!isActive) return null;

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/70 backdrop-blur-2xl animate-fade-in p-6">
      <button 
        onClick={onClose}
        className="absolute top-6 right-6 p-3 text-zinc-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="flex flex-col items-center max-w-xl w-full text-center">
        {/* Animated Soundwave Visualizer */}
        <div className="relative mb-12">
          <div className="w-28 h-28 bg-gradient-to-tr from-brand-600 to-brand-400 rounded-full flex items-center justify-center shadow-2xl shadow-brand-500/40 relative z-10">
            <Mic className="w-10 h-10 text-white animate-pulse" />
          </div>
          {/* Pulsing Liquid Rings */}
          <div className="absolute inset-0 -m-3 border-2 border-brand-500/40 rounded-full animate-ping [animation-duration:2.5s]"></div>
          <div className="absolute inset-0 -m-8 border border-brand-500/20 rounded-full animate-pulse [animation-duration:3.5s]"></div>
        </div>

        {errorMessage ? (
          <div className="mb-6 p-4 rounded-2xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-semibold flex items-center gap-2 max-w-md">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="space-y-6 w-full liquid-glass rounded-3xl p-6 sm:p-8 border border-white/20 shadow-2xl">
          <div className="min-h-[50px]">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-400 mb-1.5 flex items-center justify-center gap-1">
              <Mic className="w-3 h-3 text-brand-400" />
              Your Speech
            </p>
            <p className="text-lg font-medium text-white transition-all duration-200">
              {userTranscription || "Listening to your voice..."}
            </p>
          </div>

          <div className="min-h-[70px] pt-6 border-t border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-400 mb-1.5 flex items-center justify-center gap-1">
              <Volume2 className="w-3 h-3" />
              Doc AI Live Response
            </p>
            <p className="text-xl sm:text-2xl font-black tracking-tight text-brand-400 leading-tight">
              {aiTranscription || "Waiting for audio response..."}
            </p>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-2 text-zinc-400 text-xs">
          <Sparkles className="w-3.5 h-3.5 text-brand-500" />
          <span className="font-semibold uppercase tracking-wider text-[10px]">
            Gemini Multimodal Live & ElevenLabs Audio Active
          </span>
        </div>
      </div>
    </div>
  );
};

export default VoiceOverlay;
