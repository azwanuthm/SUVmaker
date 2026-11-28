import React from 'react';

export default function MetricsCard({ metrics, presetBadge, triangleCount }) {
  const rows = [
    { label: 'Dimensi (L×W×H)', value: `${metrics.L} × ${metrics.W} × ${metrics.H}` },
    { label: 'Jarak Roda (WB)', value: `${metrics.wb} mm (${(metrics.wbRatio * 100).toFixed(0)}%)` },
    { label: 'Unjuran Dpn / Blk', value: `${metrics.frontOverhang} / ${metrics.rearOverhang} mm` },
    { label: 'Sudut App / Dep', value: `${metrics.approachAngle}° / ${metrics.departureAngle}°`, highlight: 'text-sky-300' },
    { label: 'Sudut Breakover', value: `${metrics.breakoverAngle}°` },
    { label: 'Luas Hadapan (Af)', value: `${metrics.frontalAreaM2} m²` },
    { label: 'Nisbah Kehalusan', value: `${metrics.finenessRatio}` },
    { label: 'Anggaran Cd / CdA', value: `${metrics.estimatedCd} / ${metrics.cdA} m²`, highlight: 'text-amber-300' },
    { label: 'Nisbah Tumblehome', value: `${metrics.tumblehomeRatio} (${metrics.roofWidth} mm)` },
    { label: 'Status Pepejal B-Rep', value: `SAH • ${(triangleCount / 1000).toFixed(1)}k faset`, highlight: 'text-emerald-400' },
  ];

  return (
    <div className="fixed bottom-4 right-4 z-20 w-[300px] bg-[#0f172a]/95 backdrop-blur-md text-slate-100 rounded-2xl shadow-xl border border-slate-700/80 p-4">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
        <span className="text-xs font-bold tracking-tight text-white">
          Metrik SUV & Aerodinamik
        </span>
        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-blue-500/20 text-sky-300 border border-sky-500/30">
          {presetBadge}
        </span>
      </div>

      <div className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">{r.label}</span>
            <span className={`font-mono font-semibold ${r.highlight || 'text-slate-100'}`}>
              {r.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
