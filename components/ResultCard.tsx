import React, { useState } from 'react';
import { HealthAnalysis, PossibleCondition } from '../types';
import { 
  Volume2, 
  VolumeX, 
  Download, 
  Bookmark, 
  BookmarkCheck, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldCheck, 
  HelpCircle, 
  Activity, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { speakWithElevenLabsOrFallback, stopAudioPlayback, isAudioPlaying } from '../services/audioService';

interface ResultCardProps {
  analysis: HealthAnalysis;
  onSaveReport?: () => void;
  isSaved?: boolean;
  elevenLabsApiKey?: string;
}

const ResultCard: React.FC<ResultCardProps> = ({ 
  analysis, 
  onSaveReport, 
  isSaved = false,
  elevenLabsApiKey
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [savedLocal, setSavedLocal] = useState(isSaved);

  const urgencyColors = {
    Routine: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-400',
    Moderate: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-400',
    Urgent: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-400',
    Emergency: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-400'
  };

  const handleToggleAudio = () => {
    if (isPlayingAudio) {
      stopAudioPlayback();
      setIsPlayingAudio(false);
      return;
    }

    const narrationScript = `Clinical Educational Assessment. 
Triage Urgency: ${analysis.triageUrgency}. 
Primary observed conditions: ${analysis.possibleConditions.map(c => `${c.name} with ${c.likelihood} likelihood`).join(', ')}. 
When to see a physician: ${analysis.whenToSeeDoctor}. 
Lifestyle and clinical advice: ${analysis.healthAdvice}. 
Nutritional recommendations: ${analysis.nutritionalAdvice}.`;

    setIsPlayingAudio(true);
    speakWithElevenLabsOrFallback(narrationScript, {
      apiKey: elevenLabsApiKey,
      onStart: () => setIsPlayingAudio(true),
      onEnd: () => setIsPlayingAudio(false),
      onError: () => setIsPlayingAudio(false)
    });
  };

  const handleSave = () => {
    if (!savedLocal && onSaveReport) {
      onSaveReport();
      setSavedLocal(true);
    }
  };

  return (
    <div className="space-y-6 pb-28 max-w-3xl mx-auto px-4 animate-slide-up">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse"></span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-black dark:text-white">
              Clinical Report
            </h2>
          </div>
          <p className="text-xs text-zinc-500 font-medium mt-0.5">
            Evidence-based synthesis & differential likelihoods.
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
          {/* ElevenLabs Audio Button */}
          <button 
            onClick={handleToggleAudio}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
              isPlayingAudio 
                ? 'bg-brand-500 text-white animate-pulse' 
                : 'liquid-card text-black dark:text-white hover:border-brand-500'
            }`}
            title="Listen with ElevenLabs AI TTS"
          >
            {isPlayingAudio ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-brand-500" />}
            <span>{isPlayingAudio ? 'Pause Voice' : 'Listen with AI'}</span>
          </button>

          {/* Save to Firestore */}
          <button 
            onClick={handleSave}
            disabled={savedLocal}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
              savedLocal 
                ? 'bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800'
                : 'liquid-card text-black dark:text-white hover:border-brand-500'
            }`}
          >
            {savedLocal ? <BookmarkCheck className="w-4 h-4 text-brand-500" /> : <Bookmark className="w-4 h-4 text-brand-500" />}
            <span>{savedLocal ? 'Saved to History' : 'Save Report'}</span>
          </button>

          {/* Print/Export */}
          <button 
            onClick={() => window.print()}
            className="p-2.5 rounded-xl liquid-card text-zinc-500 hover:text-black dark:hover:text-white transition-all"
            title="Print or Export PDF"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Urgency & Triage Banner */}
      <div className={`p-5 rounded-2xl border ${urgencyColors[analysis.triageUrgency] || urgencyColors.Routine} flex items-start gap-3.5 shadow-sm`}>
        <div className="p-2 rounded-xl bg-white/60 dark:bg-black/30 shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest">Triage Level:</span>
            <span className="text-xs font-black uppercase tracking-wider">{analysis.triageUrgency}</span>
          </div>
          <p className="text-sm font-semibold mt-1 leading-relaxed">
            {analysis.whenToSeeDoctor}
          </p>
        </div>
      </div>

      {/* Differential Conditions */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 px-1">
          Observed Differential Conditions ({analysis.possibleConditions.length})
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {analysis.possibleConditions.map((condition, idx) => (
            <div 
              key={idx} 
              className="liquid-card p-6 hover:border-brand-500/50 transition-all duration-300 relative overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                <div>
                  <h4 className="text-lg sm:text-xl font-bold text-black dark:text-white">
                    {condition.name}
                  </h4>
                  <p className="text-xs sm:text-sm text-zinc-500 font-medium mt-0.5">
                    {condition.description}
                  </p>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border shrink-0 ${
                  condition.likelihood === 'High' 
                    ? 'bg-brand-500 text-white border-brand-500 shadow-sm' 
                    : condition.likelihood === 'Medium'
                    ? 'bg-brand-50 border-brand-200 text-brand-700 dark:bg-brand-950/40 dark:border-brand-800 dark:text-brand-400'
                    : 'bg-zinc-100 border-zinc-200 text-zinc-600 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400'
                }`}>
                  {condition.likelihood} Likelihood
                </span>
              </div>

              {/* Mechanism and Pathology */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-brand-500" />
                    How It Occurs
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed font-medium">
                    {condition.howItOccurs}
                  </p>
                </div>

                {condition.physiologicalMechanism && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                      Physiological Mechanism
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed font-medium">
                      {condition.physiologicalMechanism}
                    </p>
                  </div>
                )}
              </div>

              {/* Questions for Doctor */}
              {condition.recommendedQuestionsForDoctor && condition.recommendedQuestionsForDoctor.length > 0 && (
                <div className="mt-4 p-3.5 rounded-xl bg-brand-50/50 dark:bg-brand-950/20 border border-brand-100 dark:border-brand-900/40">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-400 mb-1.5 flex items-center gap-1">
                    <HelpCircle className="w-3 h-3" />
                    Ask Your Physician:
                  </p>
                  <ul className="space-y-1">
                    {condition.recommendedQuestionsForDoctor.map((q, i) => (
                      <li key={i} className="text-xs text-zinc-600 dark:text-zinc-400 flex items-start gap-1.5">
                        <span className="text-brand-500 font-bold">•</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Protocols, Advice, and Dietary Synergy */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="liquid-card p-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400 mb-2">
            Clinical Protocols
          </p>
          <h4 className="text-sm font-bold text-black dark:text-white mb-2">Preventative Actions</h4>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
            {analysis.howToAvoid}
          </p>
        </div>

        <div className="liquid-card p-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-blue-500 mb-2">
            Lifestyle Rx
          </p>
          <h4 className="text-sm font-bold text-black dark:text-white mb-2">Therapeutic Advice</h4>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
            {analysis.healthAdvice}
          </p>
        </div>

        <div className="liquid-card p-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-500 mb-2">
            Nutritional Synergy
          </p>
          <h4 className="text-sm font-bold text-black dark:text-white mb-2">Dietary Support</h4>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
            {analysis.nutritionalAdvice}
          </p>
        </div>
      </div>

      {/* Actionable Preventative Checklist */}
      {analysis.preventativeProtocols && analysis.preventativeProtocols.length > 0 && (
        <div className="liquid-card p-6">
          <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-brand-500" />
            Actionable Clinical Protocols
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {analysis.preventativeProtocols.map((protocol, i) => (
              <div key={i} className="p-3 rounded-xl bg-white/50 dark:bg-black/20 border border-zinc-200/80 dark:border-zinc-800 flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="text-xs text-zinc-700 dark:text-zinc-300 font-medium leading-relaxed">
                  {protocol}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultCard;
