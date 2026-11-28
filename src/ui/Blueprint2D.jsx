import React, { useState } from 'react';

export default function Blueprint2D({ evaluator, params, metrics }) {
  const [mode, setMode] = useState('side'); // 'side' | 'front'

  const renderSideProfile = () => {
    const { L, H, hg, xFrontAxle, xRearAxle, archR } = evaluator.landmarks;
    const vw = 280;
    const vh = 148;
    const padX = 24;
    const groundY = 122;
    const scale = Math.min((vw - padX * 2) / 5300, (groundY - 22) / 2100);

    const sx = (x) => padX + ((5300 - L) / 2 + x) * scale;
    const sy = (y) => groundY - y * scale;

    // Sample top silhouette & bottom silhouette
    const topPts = [];
    const botPts = [];
    const beltPts = [];
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * L;
      topPts.push(`${sx(x).toFixed(1)},${sy(evaluator.getTopY(x)).toFixed(1)}`);
      botPts.push(`${sx(x).toFixed(1)},${sy(evaluator.getBottomY(x)).toFixed(1)}`);
      if (x >= evaluator.landmarks.xA_base && x <= evaluator.landmarks.xTailBelt) {
        beltPts.push(`${sx(x).toFixed(1)},${sy(evaluator.getBeltlineY(x)).toFixed(1)}`);
      }
    }

    const bodyPath = `M ${topPts.join(' L ')} L ${botPts.reverse().join(' L ')} Z`;
    const wheelR = archR * 0.87 * scale;
    const archRpx = archR * scale;

    return (
      <svg viewBox={`0 0 ${vw} ${vh}`} className="w-full h-36">
        {/* Ground plane */}
        <line x1="12" y1={groundY} x2={vw - 12} y2={groundY} stroke="#cbd5e1" strokeWidth="1.2" />

        {/* Approach & Departure Angle dashed lines */}
        <line
          x1={sx(xFrontAxle - archR * 0.25)}
          y1={groundY}
          x2={sx(0) - 8}
          y2={sy(evaluator.getBottomY(0))}
          stroke="#ef4444"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
        <line
          x1={sx(xRearAxle + archR * 0.25)}
          y1={groundY}
          x2={sx(L) + 8}
          y2={sy(evaluator.getBottomY(L))}
          stroke="#ef4444"
          strokeWidth="1"
          strokeDasharray="3 2"
        />

        {/* Body silhouette */}
        <path d={bodyPath} fill="#eff6ff" stroke="#2563eb" strokeWidth="1.6" strokeLinejoin="round" />

        {/* Beltline */}
        {beltPts.length > 1 && (
          <polyline
            points={beltPts.join(' ')}
            fill="none"
            stroke="#60a5fa"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
        )}

        {/* Wheel arches & Ghost wheels */}
        {[xFrontAxle, xRearAxle].map((ax, idx) => (
          <g key={idx}>
            <circle
              cx={sx(ax)}
              cy={groundY - wheelR}
              r={archRpx}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="0.9"
              strokeDasharray="2 2"
            />
            <circle
              cx={sx(ax)}
              cy={groundY - wheelR}
              r={wheelR}
              fill="#f8fafc"
              stroke="#334155"
              strokeWidth="1.4"
            />
            <circle cx={sx(ax)} cy={groundY - wheelR} r={wheelR * 0.45} fill="#cbd5e1" />
          </g>
        ))}

        {/* Dimension annotations */}
        <text x={vw / 2} y={groundY + 15} textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
          L={metrics.L}mm | WB={metrics.wb}mm | hg={metrics.hg}mm
        </text>
        <text x="14" y="16" className="fill-blue-600 text-[9px] font-mono font-semibold">
          θw={params.windshieldAngle}° | θb={params.rearGlassAngle}°
        </text>
        <text x={vw - 14} y="16" textAnchor="end" className="fill-red-500 text-[9px] font-mono">
          App {params.approachAngle}° / Dep {params.departureAngle}°
        </text>
      </svg>
    );
  };

  const renderFrontProjection = () => {
    const { L, W, H, hg } = evaluator.landmarks;
    const vw = 280;
    const vh = 148;
    const groundY = 122;
    const cx = vw / 2;
    const scale = Math.min(200 / 2200, (groundY - 22) / 2100);

    const midStation = evaluator.evaluateStation(L * 0.52);
    const ptsRight = [];
    const ptsLeft = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const y = hg + (i / steps) * (H - hg);
      const z = midStation.halfWidthAt(y);
      ptsRight.push(`${(cx + z * scale).toFixed(1)},${(groundY - y * scale).toFixed(1)}`);
      ptsLeft.unshift(`${(cx - z * scale).toFixed(1)},${(groundY - y * scale).toFixed(1)}`);
    }

    const frontPath = `M ${ptsRight.join(' L ')} L ${ptsLeft.join(' L ')} Z`;
    const tireW = 240 * scale;
    const tireH = params.wheelArchDiameter * 0.87 * scale;
    const trackHalf = (W / 2 - 140) * scale;

    return (
      <svg viewBox={`0 0 ${vw} ${vh}`} className="w-full h-36">
        <line x1="20" y1={groundY} x2={vw - 20} y2={groundY} stroke="#cbd5e1" strokeWidth="1.2" />
        {/* Symmetry axis */}
        <line x1={cx} y1="14" x2={cx} y2={groundY + 4} stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="3 2" />

        {/* Tires */}
        <rect x={cx - trackHalf - tireW / 2} y={groundY - tireH} width={tireW} height={tireH} rx="3" fill="#334155" />
        <rect x={cx + trackHalf - tireW / 2} y={groundY - tireH} width={tireW} height={tireH} rx="3" fill="#334155" />

        {/* Cross-section silhouette */}
        <path d={frontPath} fill="#eff6ff" stroke="#2563eb" strokeWidth="1.6" strokeLinejoin="round" />

        <text x={vw / 2} y={groundY + 15} textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
          W={metrics.W}mm | H={metrics.H}mm | Af≈{metrics.frontalAreaM2}m²
        </text>
        <text x="14" y="16" className="fill-blue-600 text-[9px] font-mono font-semibold">
          Tumblehome {params.tumblehome}° | Bahu {params.shoulderShelf}mm
        </text>
      </svg>
    );
  };

  return (
    <div className="fixed top-4 right-4 z-20 w-[300px] bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/80 p-3.5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-slate-800 tracking-tight">
          Rajah Profil & Geometri
        </span>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="side">Profil Sisi (2D)</option>
          <option value="front">Unjuran Hadapan</option>
        </select>
      </div>

      <div className="flex items-center justify-end mb-1">
        <span className="text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
          Cd ≈ {metrics.estimatedCd} | Af = {metrics.frontalAreaM2} m²
        </span>
      </div>

      <div className="bg-slate-50/70 rounded-xl border border-slate-100 p-1">
        {mode === 'side' ? renderSideProfile() : renderFrontProjection()}
      </div>
    </div>
  );
}
