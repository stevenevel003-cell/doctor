import React, { useState } from 'react';
import { FoodLog, SavedHealthReport } from '../types';
import { Calendar, Trash2, Download, Volume2, ShieldAlert, Sparkles, FileText, BarChart3, Utensils, ChevronRight } from 'lucide-react';
import { speakWithElevenLabsOrFallback, stopAudioPlayback, isAudioPlaying } from '../services/audioService';

interface HistoryAnalyticsProps {
  foodLogs: FoodLog[];
  healthReports: SavedHealthReport[];
  onDeleteFoodLog: (id: string) => void;
  onDeleteHealthReport: (id: string) => void;
  onSelectHealthReport?: (report: SavedHealthReport) => void;
  elevenLabsApiKey?: string;
}

const HistoryAnalytics: React.FC<HistoryAnalyticsProps> = ({
  foodLogs,
  healthReports,
  onDeleteFoodLog,
  onDeleteHealthReport,
  onSelectHealthReport,
  elevenLabsApiKey
}) => {
  const [activeTab, setActiveTab] = useState<'LOGS' | 'REPORTS' | 'ANALYTICS'>('LOGS');
  const [playingReportId, setPlayingReportId] = useState<string | null>(null);

  // Analytics Computations
  const totalLoggedCalories = foodLogs.reduce((acc, l) => acc + l.calories, 0);
  const totalLoggedProtein = foodLogs.reduce((acc, l) => acc + l.protein, 0);
  const totalLoggedCarbs = foodLogs.reduce((acc, l) => acc + l.carbs, 0);
  const totalLoggedFat = foodLogs.reduce((acc, l) => acc + l.fat, 0);
  const avgDailyCalories = foodLogs.length > 0 ? Math.round(totalLoggedCalories / Math.max(new Set(foodLogs.map(l => new Date(l.timestamp).toDateString())).size, 1)) : 0;

  // Export Food Logs to CSV
  const handleExportCSV = () => {
    const headers = ["ID", "Date", "Time", "Food Name", "Calories (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)", "Serving Size", "Meal Type"];
    const rows = foodLogs.map(log => [
      log.id,
      new Date(log.timestamp).toLocaleDateString(),
      new Date(log.timestamp).toLocaleTimeString(),
      `"${log.name.replace(/"/g, '""')}"`,
      log.calories,
      log.protein,
      log.carbs,
      log.fat,
      `"${log.servingSize || ''}"`,
      log.mealType || 'unspecified'
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `doc_ai_food_history_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePlayAudio = (report: SavedHealthReport) => {
    if (playingReportId === report.id) {
      stopAudioPlayback();
      setPlayingReportId(null);
      return;
    }

    const narrationText = `Clinical Analysis for ${report.input || 'Clinical Scan'}. Triage urgency is ${report.analysis.triageUrgency}. Primary observed conditions: ${report.analysis.possibleConditions.map(c => `${c.name} with ${c.likelihood} likelihood`).join(', ')}. Clinical advice: ${report.analysis.healthAdvice}. Nutritional recommendation: ${report.analysis.nutritionalAdvice}. ${report.analysis.whenToSeeDoctor}`;

    setPlayingReportId(report.id);
    speakWithElevenLabsOrFallback(narrationText, {
      apiKey: elevenLabsApiKey,
      onEnd: () => setPlayingReportId(null),
      onError: () => setPlayingReportId(null)
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 pt-20 pb-28 animate-fade-in">
      {/* Tab Switcher */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-black dark:text-white">
            History & Records
          </h2>
          <p className="text-xs text-zinc-500 font-medium mt-1">
            Persisted food entries, AI clinical reports, and dietary metrics.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-card border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-black dark:text-white hover:border-brand-500 transition-all shadow-sm active:scale-95"
          title="Export CSV"
        >
          <Download className="w-3.5 h-3.5 text-brand-500" />
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>

      <div className="flex p-1 mb-8 liquid-glass rounded-2xl border border-zinc-200 dark:border-zinc-800 max-w-md mx-auto">
        <button
          onClick={() => setActiveTab('LOGS')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'LOGS' ? 'bg-brand-500 text-white shadow-md' : 'text-zinc-500 hover:text-black dark:hover:text-white'
          }`}
        >
          <Utensils className="w-3.5 h-3.5" />
          Meals ({foodLogs.length})
        </button>
        <button
          onClick={() => setActiveTab('REPORTS')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'REPORTS' ? 'bg-brand-500 text-white shadow-md' : 'text-zinc-500 hover:text-black dark:hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Health ({healthReports.length})
        </button>
        <button
          onClick={() => setActiveTab('ANALYTICS')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'ANALYTICS' ? 'bg-brand-500 text-white shadow-md' : 'text-zinc-500 hover:text-black dark:hover:text-white'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Trends
        </button>
      </div>

      {/* Tab: Food Logs */}
      {activeTab === 'LOGS' && (
        <div className="space-y-3">
          {foodLogs.length === 0 ? (
            <div className="liquid-card p-12 text-center border-dashed">
              <Utensils className="w-10 h-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-sm font-bold text-zinc-400">No meal logs recorded yet.</p>
              <p className="text-xs text-zinc-500 mt-1">Scan or describe meals on the Home tab to build your record.</p>
            </div>
          ) : (
            foodLogs.map((log) => (
              <div 
                key={log.id} 
                className="liquid-card p-4 sm:p-5 flex items-center justify-between group hover:border-brand-500/50 transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-brand-50 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-900/40 flex items-center justify-center text-lg shrink-0">
                    🍽️
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-black dark:text-white capitalize">{log.name}</h4>
                      {log.mealType && (
                        <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                          {log.mealType}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-zinc-500 font-medium">
                      <span>{log.protein}g Protein</span>
                      <span>•</span>
                      <span>{log.carbs}g Carbs</span>
                      <span>•</span>
                      <span>{log.fat}g Fat</span>
                      {log.servingSize && (
                        <>
                          <span>•</span>
                          <span className="text-zinc-400 truncate max-w-[120px]">{log.servingSize}</span>
                        </>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-400 mt-0.5">
                      {new Date(log.timestamp).toLocaleDateString()} at {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-base font-black text-black dark:text-white tracking-tight">{log.calories}</p>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">kcal</p>
                  </div>
                  <button
                    onClick={() => onDeleteFoodLog(log.id)}
                    className="opacity-60 hover:opacity-100 p-2 text-zinc-400 hover:text-rose-500 transition-colors rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20"
                    title="Delete log"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Health Reports */}
      {activeTab === 'REPORTS' && (
        <div className="space-y-4">
          {healthReports.length === 0 ? (
            <div className="liquid-card p-12 text-center border-dashed">
              <FileText className="w-10 h-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-sm font-bold text-zinc-400">No saved clinical scan reports yet.</p>
              <p className="text-xs text-zinc-500 mt-1">Run a Health Analysis scan on the Home tab and click "Save Report".</p>
            </div>
          ) : (
            healthReports.map((report) => (
              <div 
                key={report.id} 
                className="liquid-card p-5 hover:border-brand-500/50 transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                        report.analysis.triageUrgency === 'Emergency' || report.analysis.triageUrgency === 'Urgent'
                          ? 'bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/30 dark:border-rose-900 dark:text-rose-400'
                          : 'bg-brand-50 border-brand-200 text-brand-700 dark:bg-brand-950/30 dark:border-brand-900 dark:text-brand-400'
                      }`}>
                        {report.analysis.triageUrgency} Triage
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {new Date(report.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-black dark:text-white mt-1.5">
                      {report.input || "Visual Clinical Scan"}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handlePlayAudio(report)}
                      className={`p-2 rounded-xl transition-all ${
                        playingReportId === report.id
                          ? 'bg-brand-500 text-white'
                          : 'text-zinc-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/30'
                      }`}
                      title="Audio narration via ElevenLabs"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteHealthReport(report.id)}
                      className="p-2 text-zinc-400 hover:text-rose-500 transition-colors rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      title="Delete report"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                  {report.analysis.possibleConditions.slice(0, 2).map((c, i) => (
                    <div key={i} className="p-3 rounded-xl bg-white/40 dark:bg-black/20 border border-zinc-100 dark:border-zinc-800">
                      <div className="flex justify-between items-center text-xs font-bold text-black dark:text-white">
                        <span>{c.name}</span>
                        <span className="text-[10px] font-semibold text-brand-600 dark:text-brand-400">{c.likelihood}</span>
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2">{c.description}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 text-[11px] text-zinc-500 dark:text-zinc-400 italic">
                  Advice: "{report.analysis.healthAdvice.slice(0, 140)}..."
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Analytics Trends */}
      {activeTab === 'ANALYTICS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="liquid-card p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">Total Logged</p>
              <p className="text-xl font-black text-black dark:text-white">{totalLoggedCalories}</p>
              <p className="text-[10px] text-brand-600 dark:text-brand-400 font-semibold mt-0.5">kcal total</p>
            </div>
            <div className="liquid-card p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">Avg Daily</p>
              <p className="text-xl font-black text-black dark:text-white">{avgDailyCalories}</p>
              <p className="text-[10px] text-zinc-500 font-semibold mt-0.5">kcal / day</p>
            </div>
            <div className="liquid-card p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">Total Protein</p>
              <p className="text-xl font-black text-black dark:text-white">{totalLoggedProtein}g</p>
              <p className="text-[10px] text-brand-600 dark:text-brand-400 font-semibold mt-0.5">muscle recovery</p>
            </div>
            <div className="liquid-card p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">Reports Saved</p>
              <p className="text-xl font-black text-black dark:text-white">{healthReports.length}</p>
              <p className="text-[10px] text-zinc-500 font-semibold mt-0.5">clinical logs</p>
            </div>
          </div>

          <div className="liquid-card p-6">
            <h4 className="text-sm font-bold text-black dark:text-white mb-4 flex items-center justify-between">
              <span>Macronutrient Balance</span>
              <span className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider">All-Time Distribution</span>
            </h4>

            {foodLogs.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-6">Log meals to visualize macronutrient ratios.</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-brand-600 dark:text-brand-400">Protein ({totalLoggedProtein}g)</span>
                    <span className="text-zinc-500">
                      {Math.round((totalLoggedProtein * 4 / Math.max(totalLoggedCalories, 1)) * 100)}% of cals
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div 
                      className="h-full bg-brand-500 rounded-full" 
                      style={{ width: `${Math.min((totalLoggedProtein * 4 / Math.max(totalLoggedCalories, 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-blue-500">Carbohydrates ({totalLoggedCarbs}g)</span>
                    <span className="text-zinc-500">
                      {Math.round((totalLoggedCarbs * 4 / Math.max(totalLoggedCalories, 1)) * 100)}% of cals
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div 
                      className="h-full bg-blue-500 rounded-full" 
                      style={{ width: `${Math.min((totalLoggedCarbs * 4 / Math.max(totalLoggedCalories, 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-amber-500">Fat ({totalLoggedFat}g)</span>
                    <span className="text-zinc-500">
                      {Math.round((totalLoggedFat * 9 / Math.max(totalLoggedCalories, 1)) * 100)}% of cals
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 rounded-full" 
                      style={{ width: `${Math.min((totalLoggedFat * 9 / Math.max(totalLoggedCalories, 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryAnalytics;
