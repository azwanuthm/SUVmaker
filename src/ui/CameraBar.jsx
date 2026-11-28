import React from 'react';

const VIEWS = [
  { id: 'isometrik', label: 'Isometrik' },
  { id: 'depan', label: 'Depan' },
  { id: 'sisi', label: 'Sisi' },
  { id: 'atas', label: 'Atas' },
];

export default function CameraBar({ activeView, onSelectView }) {
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-white/95 backdrop-blur-md px-2 py-1.5 rounded-full shadow-md border border-slate-200/80">
      {VIEWS.map((v) => {
        const isActive = activeView === v.id;
        return (
          <button
            key={v.id}
            onClick={() => onSelectView(v.id)}
            className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-all ${
              isActive
                ? 'bg-blue-50 text-blue-600 shadow-sm ring-1 ring-blue-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {v.label}
          </button>
        );
      })}
    </div>
  );
}
