import React, { useState } from 'react';
import { UserSettings, Language, NutritionTargets } from '../types';
import { 
  Moon, 
  Sun, 
  Key, 
  Sliders, 
  Sparkles, 
  Save, 
  Check, 
  Volume2, 
  ArrowLeft 
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsProps {
  settings: UserSettings;
  onUpdateSettings: (settings: UserSettings) => void;
  targets: NutritionTargets;
  onUpdateTargets: (targets: NutritionTargets) => void;
  onBack: () => void;
}

const Settings: React.FC<SettingsProps> = ({ 
  settings, 
  onUpdateSettings, 
  targets,
  onUpdateTargets,
  onBack 
}) => {
  const languages: { code: Language; label: string }[] = [
    { code: 'en', label: 'English (US)' },
    { code: 'es', label: 'Español' },
    { code: 'fr', label: 'Français' },
  ];

  // Custom Targets State
  const [calorieTarget, setCalorieTarget] = useState(targets.dailyCalorieTarget);
  const [proteinTarget, setProteinTarget] = useState(targets.targetProtein);
  const [carbsTarget, setCarbsTarget] = useState(targets.targetCarbs);
  const [fatTarget, setFatTarget] = useState(targets.targetFat);
  const [targetsSavedSuccess, setTargetsSavedSuccess] = useState(false);

  // Custom API Keys State
  const [openAiKey, setOpenAiKey] = useState(settings.openAiApiKey || '');
  const [elevenLabsKey, setElevenLabsKey] = useState(settings.elevenLabsApiKey || '');
  const [isKeysSaved, setIsKeysSaved] = useState(false);

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateTargets({
      dailyCalorieTarget: Number(calorieTarget),
      targetProtein: Number(proteinTarget),
      targetCarbs: Number(carbsTarget),
      targetFat: Number(fatTarget)
    });
    setTargetsSavedSuccess(true);
    setTimeout(() => setTargetsSavedSuccess(false), 2000);
  };

  const handleSaveApiKeys = () => {
    onUpdateSettings({
      ...settings,
      openAiApiKey: openAiKey.trim(),
      elevenLabsApiKey: elevenLabsKey.trim()
    });
    setIsKeysSaved(true);
    setTimeout(() => setIsKeysSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-16 pb-32 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <button 
            onClick={onBack} 
            className="inline-flex items-center text-zinc-500 hover:text-black dark:hover:text-white transition-colors mb-2 font-bold text-xs uppercase tracking-widest gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <h1 className="text-3xl font-black tracking-tight text-black dark:text-white">Settings</h1>
        </div>
      </div>

      <div className="space-y-6">
        <PWAInstallButton variant="card" />

        {/* Daily Nutrition Targets Form */}
        <section className="liquid-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-black dark:text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-brand-500" />
                Custom Daily Targets
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Personalize your calorie budget and macronutrient objectives.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveTargets} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Daily Calorie Target (kcal)
              </label>
              <input
                type="number"
                value={calorieTarget}
                onChange={(e) => setCalorieTarget(Number(e.target.value))}
                className="w-full mt-1 px-4 py-2.5 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-sm font-bold text-black dark:text-white"
                min="500"
                max="10000"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[9px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                  Protein (g)
                </label>
                <input
                  type="number"
                  value={proteinTarget}
                  onChange={(e) => setProteinTarget(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-black dark:text-white"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold uppercase tracking-wider text-blue-500">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  value={carbsTarget}
                  onChange={(e) => setCarbsTarget(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-black dark:text-white"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold uppercase tracking-wider text-amber-500">
                  Fat (g)
                </label>
                <input
                  type="number"
                  value={fatTarget}
                  onChange={(e) => setFatTarget(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-black dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 cal-button-primary text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-2"
            >
              {targetsSavedSuccess ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {targetsSavedSuccess ? 'Targets Updated!' : 'Save Targets'}
            </button>
          </form>
        </section>

        {/* AI & Audio Integrations (ElevenLabs & OpenAI) */}
        <section className="liquid-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-black dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-500" />
                Advanced AI &amp; Voice API Keys
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Configure ElevenLabs for high-fidelity TTS voice &amp; OpenAI fallback routing.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-brand-500" />
                ElevenLabs API Key (High-Fidelity Voice Narration)
              </label>
              <input
                type="password"
                placeholder="xi-api-key (optional - falls back to native voice)"
                value={elevenLabsKey}
                onChange={(e) => setElevenLabsKey(e.target.value)}
                className="w-full mt-1 px-4 py-2.5 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-black dark:text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-blue-500" />
                OpenAI API Key (Optional Multimodal Fallback)
              </label>
              <input
                type="password"
                placeholder="sk-proj-... (optional fallback)"
                value={openAiKey}
                onChange={(e) => setOpenAiKey(e.target.value)}
                className="w-full mt-1 px-4 py-2.5 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-black dark:text-white"
              />
            </div>

            <button
              onClick={handleSaveApiKeys}
              className="w-full py-3 rounded-xl liquid-card border border-zinc-200 dark:border-zinc-800 text-xs font-bold uppercase tracking-wider text-black dark:text-white hover:border-brand-500 flex items-center justify-center gap-2"
            >
              {isKeysSaved ? <Check className="w-4 h-4 text-brand-500" /> : <Save className="w-4 h-4" />}
              {isKeysSaved ? 'API Preferences Saved' : 'Save API Configuration'}
            </button>
          </div>
        </section>

        {/* Appearance & Theme */}
        <section className="liquid-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {settings.theme === 'dark' ? <Moon className="w-5 h-5 text-brand-500" /> : <Sun className="w-5 h-5 text-amber-500" />}
              <div>
                <h3 className="text-sm font-bold text-black dark:text-white">Liquid Glass Theme</h3>
                <p className="text-xs text-zinc-500 font-medium">Toggle dark mode visual atmosphere.</p>
              </div>
            </div>
            <button 
              onClick={() => onUpdateSettings({ ...settings, theme: settings.theme === 'light' ? 'dark' : 'light' })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.theme === 'dark' ? 'bg-brand-500' : 'bg-zinc-200 dark:bg-zinc-700'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${settings.theme === 'dark' ? 'translate-x-6 bg-white' : 'translate-x-1 bg-white'}`} />
            </button>
          </div>
        </section>

        {/* Language Selection */}
        <section className="liquid-card p-6">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Language &amp; Locale</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => onUpdateSettings({ ...settings, language: lang.code })}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-center ${
                  settings.language === lang.code 
                    ? 'border-brand-500 bg-brand-500 text-white shadow-sm' 
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Settings;
