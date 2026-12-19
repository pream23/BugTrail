import React from 'react';
import { Loader2 } from 'lucide-react';

export const Spinner = ({ label = 'Loading...', fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium text-slate-600">{label}</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-2.5">
      <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
};

export default Spinner;
