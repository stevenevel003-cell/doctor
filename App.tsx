import React, { useState, useEffect, FormEvent, useRef } from 'react';
import Header from './components/Header';
import Disclaimer from './components/Disclaimer';
import ResultCard from './components/ResultCard';
import Settings from './components/Settings';
import CalorieTracker from './components/CalorieTracker';
import VoiceOverlay from './components/VoiceOverlay';
import BottomNav from './components/BottomNav';
import HistoryAnalytics from './components/HistoryAnalytics';
import { analyzeHealthCondition, estimateNutrients } from './services/geminiService';
import { 
  HealthAnalysis, 
  AnalysisStatus, 
  Scene, 
  UserSettings, 
  AppMode, 
  FoodLog, 
  NutritionTargets,
  SavedHealthReport
} from './types';
import { requestMicrophonePermission } from './services/audioService';
import { Camera, Mic, Sparkles, Utensils, HeartPulse, X, AlertCircle } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import { OfflineIndicator } from './components/OfflineIndicator';

const DEFAULT_TARGETS: NutritionTargets = {
  dailyCalorieTarget: 2200,
  targetProtein: 140,
  targetCarbs: 220,
  targetFat: 65
};

const App: React.FC = () => {
  const [currentScene, setCurrentScene] = useState<Scene>('HOME');
  const [appMode, setAppMode] = useState<AppMode>('CALORIES');
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [userTranscription, setUserTranscription] = useState('');
  const [aiTranscription, setAiTranscription] = useState('');

  const [targets, setTargets] = useState<NutritionTargets>(() => {
    const saved = localStorage.getItem('docai_targets');
    return saved ? JSON.parse(saved) : DEFAULT_TARGETS;
  });

  const [foodLogs, setFoodLogs] = useState<FoodLog[]>(() => {
    const saved = localStorage.getItem('docai_food_logs');
    return saved ? JSON.parse(saved) : [];
  });

  const [healthReports, setHealthReports] = useState<SavedHealthReport[]>(() => {
    const saved = localStorage.getItem('docai_health_reports');
    return saved ? JSON.parse(saved) : [];
  });

  // Local settings with API key overrides
  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = localStorage.getItem('calai_settings');
    return saved ? JSON.parse(saved) : { 
      theme: 'light', 
      language: 'en',
      openAiApiKey: '',
      elevenLabsApiKey: ''
    };
  });

  const [input, setInput] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [analysis, setAnalysis] = useState<HealthAnalysis | null>(null);
  const [latestNutrientResult, setLatestNutrientResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioContextsRef = useRef<{ input: AudioContext; output: AudioContext } | null>(null);
  const liveWsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const playbackSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const userTranscriptionRef = useRef<string>('');

  // Persist logs, reports, and targets locally
  useEffect(() => {
    localStorage.setItem('docai_food_logs', JSON.stringify(foodLogs));
  }, [foodLogs]);

  useEffect(() => {
    localStorage.setItem('docai_health_reports', JSON.stringify(healthReports));
  }, [healthReports]);

  useEffect(() => {
    localStorage.setItem('docai_targets', JSON.stringify(targets));
  }, [targets]);

  // Theme application
  useEffect(() => {
    localStorage.setItem('calai_settings', JSON.stringify(settings));
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  // Register PWA Service Worker via vite-plugin-pwa
  useEffect(() => {
    registerSW({
      immediate: true,
      onRegisterError(err) {
        console.debug('SW registration error', err);
      },
    });
  }, []);

  // Voice Helpers (Audio encoding/decoding for Live API)
  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    return bytes;
  };

  const encode = (bytes: Uint8Array) => {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  };

  async function decodeAudioData(data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
    return buffer;
  }

  const startVoiceMode = async () => {
    const perm = await requestMicrophonePermission();
    if (!perm.granted) {
      setVoiceError(perm.error || "Microphone access is required.");
      setIsVoiceActive(true);
      return;
    }

    try {
      setVoiceError(null);
      setIsVoiceActive(true);
      userTranscriptionRef.current = '';
      setUserTranscription('');
      setAiTranscription('');

      const inCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextsRef.current = { input: inCtx, output: outCtx };

      let nextStartTime = 0;
      const sources = playbackSourcesRef.current;
      sources.clear();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProtocol}//${window.location.host}/api/live?mode=${appMode}`);
      liveWsRef.current = ws;

      ws.onopen = () => {
        const source = inCtx.createMediaStreamSource(stream);
        const scriptProcessor = inCtx.createScriptProcessor(4096, 1, 1);
        scriptProcessorRef.current = scriptProcessor;
        scriptProcessor.onaudioprocess = (e) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const inputData = e.inputBuffer.getChannelData(0);
          const int16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
          const pcmBase64 = encode(new Uint8Array(int16.buffer));
          ws.send(JSON.stringify({ audio: pcmBase64 }));
        };
        source.connect(scriptProcessor);
        scriptProcessor.connect(inCtx.destination);
      };

      ws.onmessage = async (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.error) {
            setVoiceError(msg.error);
            return;
          }
          if (msg.inputTranscript) {
            userTranscriptionRef.current += msg.inputTranscript;
            setUserTranscription(userTranscriptionRef.current);
          }
          if (msg.outputTranscript) {
            setAiTranscription(prev => prev + msg.outputTranscript);
          }
          if (msg.audio) {
            nextStartTime = Math.max(nextStartTime, outCtx.currentTime);
            const buffer = await decodeAudioData(decode(msg.audio), outCtx);
            const source = outCtx.createBufferSource();
            source.buffer = buffer;
            source.connect(outCtx.destination);
            source.onended = () => sources.delete(source);
            source.start(nextStartTime);
            nextStartTime += buffer.duration;
            sources.add(source);
          }
          if (msg.interrupted) {
            sources.forEach(s => {
              try { s.stop(); } catch (_) {}
            });
            sources.clear();
            nextStartTime = 0;
          }
        } catch (err) {
          console.error('Error handling Live WebSocket message:', err);
        }
      };

      ws.onerror = () => {
        setVoiceError("Live audio session disconnected. You can retry or use text/camera.");
      };

      ws.onclose = () => {
        if (liveWsRef.current === ws) {
          liveWsRef.current = null;
        }
      };
    } catch (err: any) {
      console.error(err);
      setVoiceError(err.message || "Failed to start microphone session.");
    }
  };

  const stopVoiceMode = () => {
    if (scriptProcessorRef.current) {
      try { scriptProcessorRef.current.disconnect(); } catch (_) {}
      scriptProcessorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => {
        try { t.stop(); } catch (_) {}
      });
      mediaStreamRef.current = null;
    }
    playbackSourcesRef.current.forEach(s => {
      try { s.stop(); } catch (_) {}
    });
    playbackSourcesRef.current.clear();
    if (liveWsRef.current) {
      try { liveWsRef.current.close(); } catch (_) {}
      liveWsRef.current = null;
    }
    if (audioContextsRef.current) {
      try { audioContextsRef.current.input.close(); } catch (_) {}
      try { audioContextsRef.current.output.close(); } catch (_) {}
      audioContextsRef.current = null;
    }
    setIsVoiceActive(false);
    if (userTranscriptionRef.current) setInput(userTranscriptionRef.current);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !image) return;

    setStatus(AnalysisStatus.LOADING);
    setError(null);
    setLatestNutrientResult(null);

    if (window.navigator.vibrate) window.navigator.vibrate(10);

    try {
      const imageBase64 = image ? image.split(',')[1] : undefined;
      const aiOptions = {
        openAiApiKey: settings.openAiApiKey
      };

      if (appMode === 'HEALTH') {
        const result = await analyzeHealthCondition(input, imageBase64, aiOptions);
        setAnalysis(result);
        setStatus(AnalysisStatus.SUCCESS);
        setTimeout(() => {
          document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else {
        const estimate = await estimateNutrients(input, imageBase64, aiOptions);
        setLatestNutrientResult(estimate);
        
        const newLogData: FoodLog = {
          id: Math.random().toString(36).substring(2, 11),
          name: estimate.foodName,
          calories: estimate.calories,
          protein: estimate.protein,
          carbs: estimate.carbs,
          fat: estimate.fat,
          servingSize: estimate.servingSize,
          confidenceScore: estimate.confidenceScore,
          mealType: 'lunch',
          timestamp: Date.now()
        };

        setFoodLogs(prev => [newLogData, ...prev]);

        setInput('');
        setImage(null);
        setStatus(AnalysisStatus.SUCCESS);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Processing error. Please refine your query or upload a clearer photo.");
      setStatus(AnalysisStatus.ERROR);
    }
  };

  const handleSaveHealthReport = () => {
    if (!analysis) return;
    const newReport: SavedHealthReport = {
      id: Math.random().toString(36).substring(2, 11),
      timestamp: Date.now(),
      input: input || (image ? "Visual Clinical Symptom Scan" : "General Health Query"),
      analysis
    };
    setHealthReports(prev => [newReport, ...prev]);
  };

  const handleDeleteFoodLog = (id: string) => {
    setFoodLogs(prev => prev.filter(l => l.id !== id));
  };

  const handleDeleteHealthReport = (id: string) => {
    setHealthReports(prev => prev.filter(r => r.id !== id));
  };

  const handleUpdateTargets = (newTargets: NutritionTargets) => {
    setTargets(newTargets);
  };

  return (
    <div className="min-h-screen selection:bg-brand-500 selection:text-white dark:selection:bg-brand-500 dark:selection:text-white flex flex-col justify-between">
      {/* Voice Overlay */}
      <VoiceOverlay 
        isActive={isVoiceActive} 
        onClose={stopVoiceMode} 
        userTranscription={userTranscription}
        aiTranscription={aiTranscription}
        errorMessage={voiceError}
      />

      {/* Fixed Top Glass Header */}
      <Header />

      {/* Main View Container */}
      <main className="flex-1 w-full pt-16">
        {currentScene === 'SETTINGS' ? (
          <Settings 
            settings={settings} 
            onUpdateSettings={setSettings}
            targets={targets}
            onUpdateTargets={handleUpdateTargets}
            onBack={() => setCurrentScene('HOME')}
          />
        ) : currentScene === 'TRACKER' ? (
          <div className="pt-8">
            <CalorieTracker 
              logs={foodLogs} 
              onDeleteLog={handleDeleteFoodLog}
              onAddManualLog={(manualLog) => {
                setFoodLogs(prev => [{ id: Math.random().toString(36).substring(2, 11), ...manualLog }, ...prev]);
              }}
              goal={targets.dailyCalorieTarget}
              targetProtein={targets.targetProtein}
              targetCarbs={targets.targetCarbs}
              targetFat={targets.targetFat}
            />
          </div>
        ) : currentScene === 'HISTORY' ? (
          <HistoryAnalytics 
            foodLogs={foodLogs}
            healthReports={healthReports}
            onDeleteFoodLog={handleDeleteFoodLog}
            onDeleteHealthReport={handleDeleteHealthReport}
            onSelectHealthReport={(rep) => {
              setAnalysis(rep.analysis);
              setAppMode('HEALTH');
              setCurrentScene('HOME');
            }}
            elevenLabsApiKey={settings.elevenLabsApiKey}
          />
        ) : (
          /* HOME / SCANNER SCENE */
          <div className="max-w-3xl mx-auto px-4 pt-4 pb-28">

            {/* Mode Switcher */}
            <div className="flex justify-center mb-6">
              <div className="inline-flex p-1.5 liquid-glass rounded-2xl border border-white/40 dark:border-white/10 shadow-lg">
                <button 
                  onClick={() => setAppMode('CALORIES')}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                    appMode === 'CALORIES' ? 'bg-brand-500 text-white shadow-md' : 'text-zinc-500 hover:text-black dark:hover:text-white'
                  }`}
                >
                  <Utensils className="w-4 h-4" />
                  Calorie & Food Scan
                </button>
                <button 
                  onClick={() => setAppMode('HEALTH')}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                    appMode === 'HEALTH' ? 'bg-brand-500 text-white shadow-md' : 'text-zinc-500 hover:text-black dark:hover:text-white'
                  }`}
                >
                  <HeartPulse className="w-4 h-4" />
                  Health Analysis
                </button>
              </div>
            </div>

            {/* Input & Scanner Liquid Glass Card */}
            <section className="mb-8">
              <div className={`liquid-glass rounded-3xl relative transition-all duration-300 p-2 border border-white/50 dark:border-white/10 shadow-2xl overflow-hidden ${
                status === AnalysisStatus.LOADING ? 'opacity-70 pointer-events-none' : ''
              }`}>
                {/* Ambient glow */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>

                <form onSubmit={handleSubmit} className="flex flex-col relative z-10">
                  <div className="p-4 sm:p-6">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        appMode === 'HEALTH' 
                          ? "Describe symptoms, onset, rash, pain, or sensations..." 
                          : "Describe your meal (e.g., grilled salmon with quinoa and asparagus)..."
                      }
                      className="w-full h-28 sm:h-36 bg-transparent border-none focus:ring-0 text-base sm:text-lg font-medium text-black dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 resize-none"
                    />
                    
                    {/* Thumbnail preview */}
                    {image && (
                      <div className="relative inline-block mt-2">
                        <img 
                          src={image} 
                          alt="Captured food or symptom" 
                          className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-2xl border-2 border-brand-500 shadow-xl" 
                        />
                        <button 
                          type="button" 
                          onClick={() => setImage(null)}
                          className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-md hover:scale-105 transition-transform"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-col sm:flex-row items-center justify-between p-2.5 liquid-card gap-3">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brand-500/15 hover:bg-brand-500/25 border border-brand-500/30 text-brand-700 dark:text-brand-400 font-bold text-xs uppercase tracking-wider transition-all"
                        title="Capture or upload photo"
                      >
                        <input 
                          type="file" 
                          accept="image/*" 
                          capture="environment" 
                          className="hidden" 
                          ref={fileInputRef} 
                          onChange={handleImageUpload} 
                        />
                        <Camera className="w-4 h-4" />
                        <span>{image ? "Retake Photo" : appMode === 'HEALTH' ? "Scan Symptom" : "Scan Meal"}</span>
                      </button>

                      <button 
                        type="button"
                        onClick={startVoiceMode}
                        className="p-3 rounded-xl liquid-card text-zinc-500 hover:text-brand-500 hover:border-brand-500 transition-all"
                        title="Voice Live Mode"
                      >
                        <Mic className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={status === AnalysisStatus.LOADING || (!input.trim() && !image)}
                      className="w-full sm:w-auto px-8 py-3.5 cal-button-primary text-xs uppercase tracking-widest font-bold disabled:opacity-40 flex items-center justify-center gap-2"
                    >
                      {status === AnalysisStatus.LOADING ? (
                        <span>Analyzing Vision...</span>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>{appMode === 'HEALTH' ? 'Analyze Symptoms' : 'Estimate Macros'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {status === AnalysisStatus.LOADING && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl z-50 bg-white/40 dark:bg-black/40 backdrop-blur-sm">
                    <div className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-xs font-bold uppercase tracking-widest text-black dark:text-white mt-3">
                      Doc AI Multimodal Reasoning...
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Notification of Added Meal */}
            {latestNutrientResult && appMode === 'CALORIES' && (
              <div className="mb-6 p-4 rounded-2xl liquid-glass border border-brand-500/40 shadow-xl flex items-center justify-between animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-500 flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-black dark:text-white capitalize">
                      Logged {latestNutrientResult.foodName}
                    </h4>
                    <p className="text-xs text-zinc-500">
                      {latestNutrientResult.calories} kcal • {latestNutrientResult.protein}g Protein • {latestNutrientResult.carbs}g Carbs • {latestNutrientResult.fat}g Fat
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setCurrentScene('TRACKER')}
                  className="px-3 py-1.5 rounded-xl cal-button-primary text-[10px] uppercase tracking-wider font-bold"
                >
                  View Tracker
                </button>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div className="mb-8 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 flex items-center gap-3 text-rose-600 dark:text-rose-400 text-xs font-semibold animate-fade-in">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Health Disclaimer & Result Display */}
            {appMode === 'HEALTH' && (
              <>
                <Disclaimer />
                {status === AnalysisStatus.SUCCESS && analysis && (
                  <div id="results" className="scroll-mt-20">
                    <ResultCard 
                      analysis={analysis} 
                      onSaveReport={handleSaveHealthReport}
                      elevenLabsApiKey={settings.elevenLabsApiKey}
                    />
                  </div>
                )}
              </>
            )}

            {/* Embedded Tracker Preview on Home for Quick Glance */}
            {appMode === 'CALORIES' && foodLogs.length > 0 && (
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4 px-1">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">
                    Today's Quick Summary
                  </h3>
                  <button
                    onClick={() => setCurrentScene('TRACKER')}
                    className="text-xs font-bold text-brand-500 hover:underline"
                  >
                    Open Full Tracker →
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="liquid-card p-4 text-center">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase">Calories</p>
                    <p className="text-xl font-black text-black dark:text-white mt-1">
                      {foodLogs.reduce((acc, l) => acc + l.calories, 0)}
                    </p>
                    <p className="text-[10px] text-zinc-400">kcal</p>
                  </div>
                  <div className="liquid-card p-4 text-center">
                    <p className="text-[10px] font-bold text-brand-600 dark:text-brand-400 uppercase">Protein</p>
                    <p className="text-xl font-black text-black dark:text-white mt-1">
                      {foodLogs.reduce((acc, l) => acc + l.protein, 0)}g
                    </p>
                    <p className="text-[10px] text-zinc-400">muscle recovery</p>
                  </div>
                  <div className="liquid-card p-4 text-center">
                    <p className="text-[10px] font-bold text-blue-500 uppercase">Carbs</p>
                    <p className="text-xl font-black text-black dark:text-white mt-1">
                      {foodLogs.reduce((acc, l) => acc + l.carbs, 0)}g
                    </p>
                    <p className="text-[10px] text-zinc-400">energy</p>
                  </div>
                  <div className="liquid-card p-4 text-center">
                    <p className="text-[10px] font-bold text-amber-500 uppercase">Fat</p>
                    <p className="text-xl font-black text-black dark:text-white mt-1">
                      {foodLogs.reduce((acc, l) => acc + l.fat, 0)}g
                    </p>
                    <p className="text-[10px] text-zinc-400">lipids</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Fixed Liquid Glass Bottom Navigation Bar */}
      <BottomNav 
        currentScene={currentScene} 
        onSelectScene={setCurrentScene} 
      />
    </div>
  );
};

export default App;
