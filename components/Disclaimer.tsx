import React from 'react';

const Disclaimer: React.FC = () => {
  return (
    <div className="mt-8 mb-12 p-4 border border-brand-100 dark:border-brand-900/30 rounded-xl bg-white dark:bg-brand-950/50 text-center max-w-2xl mx-auto">
      <p className="text-[10px] text-brand-500 dark:text-brand-400 font-bold uppercase tracking-widest mb-1">
        Nutrition Disclaimer
      </p>
      <p className="text-[11px] text-zinc-400 dark:text-zinc-600 leading-relaxed italic">
        This is an educational assistant. It identifies patterns based on nutritional data but is not a medical professional. Always consult a physician for official diagnoses.
      </p>
    </div>
  );
};

export default Disclaimer;