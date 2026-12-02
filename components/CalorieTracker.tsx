import React, { useState } from 'react';
import { FoodLog } from '../types';
import { Plus, Trash2, Flame, Utensils, PieChart, ShieldCheck, ChevronRight } from 'lucide-react';

interface CalorieTrackerProps {
  logs: FoodLog[];
  onDeleteLog: (id: string) => void;
  onAddManualLog?: (log: Omit<FoodLog, 'id'>) => void;
  goal?: number;
  targetProtein?: number;
  targetCarbs?: number;
  targetFat?: number;
}

const CalorieTracker: React.FC<CalorieTrackerProps> = ({ 
  logs, 
  onDeleteLog, 
  onAddManualLog,
  goal = 2200,
  targetProtein = 140,
  targetCarbs = 220,
  targetFat = 65
}) => {
  const [selectedMealType, setSelectedMealType] = useState<string>('all');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  
  // Quick Add State
  const [manualName, setManualName] = useState('');
  const [manualCalories, setManualCalories] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');
  const [manualMealType, setManualMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('lunch');

  // Filter logs for today
  const todayTimestamp = new Date().setHours(0, 0, 0, 0);
  const todayLogs = logs.filter(l => new Date(l.timestamp).setHours(0, 0, 0, 0) === todayTimestamp);

  const displayedLogs = selectedMealType === 'all' 
    ? todayLogs 
    : todayLogs.filter(l => (l.mealType || 'snack') === selectedMealType);

  const totalCalories = todayLogs.reduce((acc, log) => acc + log.calories, 0);
  const totalProtein = todayLogs.reduce((acc, log) => acc + log.protein, 0);
  const totalCarbs = todayLogs.reduce((acc, log) => acc + log.carbs, 0);
  const totalFat = todayLogs.reduce((acc, log) => acc + log.fat, 0);
  
  const calPercentage = Math.min((totalCalories / goal) * 100, 100);
  const remainingCals = Math.max(goal - totalCalories, 0);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName || !manualCalories) return;

    onAddManualLog?.({
      name: manualName.trim(),
      calories: Number(manualCalories) || 0,
      protein: Number(manualProtein) || 0,
      carbs: Number(manualCarbs) || 0,
      fat: Number(manualFat) || 0,
      mealType: manualMealType,
      timestamp: Date.now()
    });

    setManualName('');
    setManualCalories('');
    setManualProtein('');
    setManualCarbs('');
    setManualFat('');
    setIsQuickAddOpen(false);
  };

  return (
    <div className="space-y-6 pb-28 animate-fade-in max-w-3xl mx-auto px-4">
      {/* Liquid Glass Daily Budget Card */}
      <div className="liquid-glass rounded-3xl p-6 sm:p-8 border border-white/40 dark:border-white/10 shadow-2xl relative overflow-hidden">
        {/* Glow ambient background highlight */}
        <div className="absolute -right-16 -top-16 w-48 h-48 bg-brand-500/15 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Flame className="w-4 h-4 text-brand-500" />
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400">
                Daily Caloric Budget
              </p>
            </div>
            <h3 className="text-4xl sm:text-5xl font-black tracking-tight text-black dark:text-white">
              {totalCalories} <span className="text-zinc-400 text-lg sm:text-xl font-semibold">/ {goal} kcal</span>
            </h3>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-0.5">
              Net Remaining
            </p>
            <p className={`text-2xl font-black tracking-tight ${remainingCals > 0 ? 'text-brand-600 dark:text-brand-400' : 'text-rose-500'}`}>
              {remainingCals} <span className="text-xs font-bold text-zinc-400">kcal</span>
            </p>
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="w-full h-3 bg-zinc-200/80 dark:bg-zinc-800 rounded-full overflow-hidden mb-6 shadow-inner">
          <div 
            className="h-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all duration-700 ease-out rounded-full shadow-md" 
            style={{ width: `${calPercentage}%` }}
          />
        </div>

        {/* Macronutrient breakdown */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-5 border-t border-zinc-200/60 dark:border-zinc-800">
          <div className="liquid-card p-3 sm:p-4 text-center">
            <p className="text-[9px] font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400 mb-1">Protein</p>
            <p className="text-base sm:text-lg font-black text-black dark:text-white">{totalProtein}g</p>
            <p className="text-[9px] text-zinc-400 mt-0.5">Target: {targetProtein}g</p>
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full mt-2 overflow-hidden">
              <div 
                className="h-full bg-brand-500 rounded-full" 
                style={{ width: `${Math.min((totalProtein / targetProtein) * 100, 100)}%` }} 
              />
            </div>
          </div>

          <div className="liquid-card p-3 sm:p-4 text-center">
            <p className="text-[9px] font-bold uppercase tracking-widest text-blue-500 mb-1">Carbs</p>
            <p className="text-base sm:text-lg font-black text-black dark:text-white">{totalCarbs}g</p>
            <p className="text-[9px] text-zinc-400 mt-0.5">Target: {targetCarbs}g</p>
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full mt-2 overflow-hidden">
              <div 
                className="h-full bg-blue-500 rounded-full" 
                style={{ width: `${Math.min((totalCarbs / targetCarbs) * 100, 100)}%` }} 
              />
            </div>
          </div>

          <div className="liquid-card p-3 sm:p-4 text-center">
            <p className="text-[9px] font-bold uppercase tracking-widest text-amber-500 mb-1">Fats</p>
            <p className="text-base sm:text-lg font-black text-black dark:text-white">{totalFat}g</p>
            <p className="text-[9px] text-zinc-400 mt-0.5">Target: {targetFat}g</p>
            <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full mt-2 overflow-hidden">
              <div 
                className="h-full bg-amber-500 rounded-full" 
                style={{ width: `${Math.min((totalFat / targetFat) * 100, 100)}%` }} 
              />
            </div>
          </div>
        </div>
      </div>

      {/* Meal type filter and Quick Add action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {['all', 'breakfast', 'lunch', 'dinner', 'snack'].map((type) => (
            <button
              key={type}
              onClick={() => setSelectedMealType(type)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider capitalize whitespace-nowrap transition-all ${
                selectedMealType === type
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'liquid-card text-zinc-500 hover:text-black dark:hover:text-white'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <button
          onClick={() => setIsQuickAddOpen(true)}
          className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl cal-button-primary text-xs font-bold uppercase tracking-wider shadow-sm active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Quick Add
        </button>
      </div>

      {/* Quick Add Modal */}
      {isQuickAddOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="liquid-glass rounded-3xl w-full max-w-md p-6 border border-white/40 dark:border-white/10 shadow-2xl relative">
            <h3 className="text-xl font-bold text-black dark:text-white mb-4">Quick Log Meal</h3>
            <form onSubmit={handleQuickAddSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Meal Name</label>
                <input
                  type="text"
                  placeholder="e.g. Greek Yogurt & Berries"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-sm focus:border-brand-500 text-black dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Calories (kcal)</label>
                  <input
                    type="number"
                    placeholder="350"
                    value={manualCalories}
                    onChange={(e) => setManualCalories(e.target.value)}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-sm focus:border-brand-500 text-black dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Meal Type</label>
                  <select
                    value={manualMealType}
                    onChange={(e: any) => setManualMealType(e.target.value)}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-sm focus:border-brand-500 text-black dark:text-white"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="snack">Snack</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[9px] font-bold uppercase text-zinc-400">Protein (g)</label>
                  <input
                    type="number"
                    placeholder="25"
                    value={manualProtein}
                    onChange={(e) => setManualProtein(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-xs text-black dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase text-zinc-400">Carbs (g)</label>
                  <input
                    type="number"
                    placeholder="30"
                    value={manualCarbs}
                    onChange={(e) => setManualCarbs(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-xs text-black dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase text-zinc-400">Fat (g)</label>
                  <input
                    type="number"
                    placeholder="10"
                    value={manualFat}
                    onChange={(e) => setManualFat(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-white/60 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-xs text-black dark:text-white"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 font-bold text-xs uppercase tracking-wider text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 cal-button-primary font-bold text-xs uppercase tracking-wider"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Food Logs List */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400 px-1">
          Today's Meals ({displayedLogs.length})
        </h4>

        {displayedLogs.length === 0 ? (
          <div className="liquid-card p-10 text-center border-dashed">
            <Utensils className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mx-auto mb-2" />
            <p className="text-sm text-zinc-400 font-semibold">No food logs for this selection.</p>
            <p className="text-xs text-zinc-500 mt-1">Tap "Scan Meal" or "Quick Add" above to record nutrition.</p>
          </div>
        ) : (
          displayedLogs.map((log) => (
            <div 
              key={log.id} 
              className="liquid-card p-4 sm:p-5 flex items-center justify-between group hover:border-brand-500/50 transition-all"
            >
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-10 h-10 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900/40 flex items-center justify-center text-lg shrink-0">
                  🥗
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h5 className="text-sm font-bold text-black dark:text-white capitalize">{log.name}</h5>
                    {log.confidenceScore && (
                      <span className="text-[9px] font-bold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/40 px-1.5 py-0.5 rounded-md border border-brand-200 dark:border-brand-800">
                        {log.confidenceScore}% AI match
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 font-medium mt-0.5">
                    {log.protein}g Protein • {log.carbs}g Carbs • {log.fat}g Fat
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-base font-black tracking-tight text-black dark:text-white">{log.calories}</span>
                  <span className="text-[10px] font-bold uppercase text-zinc-400 ml-1">kcal</span>
                </div>
                <button 
                  onClick={() => onDeleteLog(log.id)}
                  className="opacity-60 hover:opacity-100 p-2 text-zinc-400 hover:text-rose-500 transition-all rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20"
                  title="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CalorieTracker;
