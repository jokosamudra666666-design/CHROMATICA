import React from 'react';
import { useChromatica } from '../context/ChromaticaContext';

export const Toast: React.FC = () => {
  const { toastMessage } = useChromatica();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-gutter-lg right-gutter-lg z-50 flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-deep-black/95 backdrop-blur-xl border border-cyan/50 shadow-[0_12px_32px_rgba(0,0,0,0.8)]"
    >
      <span className="material-symbols-outlined text-cyan text-[18px]" aria-hidden="true">
        info
      </span>
      <span className="font-body text-body-md text-pure-white">{toastMessage}</span>
    </div>
  );
};
