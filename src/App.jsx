import React, { useMemo, useState, useCallback } from 'react';
import { SUV_PRESETS, DEFAULT_VIEW_OPTIONS } from './config/presets.js';
import { sanitizeParams } from './utils/validator.js';
import { computeMetrics } from './utils/aeroMath.js';
import { buildMainBodyGeometry } from './cad/mainBody.js';
import { buildStylingDetails } from './cad/stylingDetails.js';
import { exportToSTEP, exportToSTL, triggerDownload } from './cad/exporter.js';
import SceneViewport from './viewer/SceneViewport.jsx';
import ControlPanel from './ui/ControlPanel.jsx';
import CameraBar from './ui/CameraBar.jsx';
import Blueprint2D from './ui/Blueprint2D.jsx';
import MetricsCard from './ui/MetricsCard.jsx';

export default function App() {
  const [activePresetId, setActivePresetId] = useState('crossover');
  const [params, setParams] = useState(() => sanitizeParams(SUV_PRESETS.crossover.params));
  const [viewOptions, setViewOptions] = useState(DEFAULT_VIEW_OPTIONS);
  const [cameraPreset, setCameraPreset] = useState('isometrik');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [exporting, setExporting] = useState(false);

  const handleSelectPreset = useCallback((presetId) => {
    const preset = SUV_PRESETS[presetId];
    if (!preset) return;
    setActivePresetId(presetId);
    setParams(sanitizeParams(preset.params));
  }, []);

  const handleParamChange = useCallback((key, value) => {
    setParams((prev) => sanitizeParams({ ...prev, [key]: value }));
  }, []);

  const handleViewOptionChange = useCallback((key, value) => {
    setViewOptions((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSelectCamera = useCallback((viewId) => {
    setCameraPreset(viewId);
    setCameraTrigger((c) => c + 1);
  }, []);

  // Build parametric SUV CAD geometry & details
  const cadResult = useMemo(() => {
    const { geometry: mainBodyGeom, evaluator } = buildMainBodyGeometry(params);
    const details = buildStylingDetails(params, evaluator);

    // Count triangles for status readout
    const allGeoms = [
      mainBodyGeom,
      ...details.bodyAddonGeoms,
      ...details.trimGeoms,
      ...details.glassGeoms,
      ...details.accentGeoms,
      ...details.lightRearGeoms,
    ];
    let triCount = 0;
    for (const g of allGeoms) {
      if (g.getIndex()) triCount += g.getIndex().count / 3;
      else if (g.getAttribute('position')) triCount += g.getAttribute('position').count / 3;
    }

    return { mainBodyGeom, evaluator, details, allGeoms, triCount };
  }, [params]);

  const metrics = useMemo(() => computeMetrics(params), [params]);

  const handleExportSTEP = useCallback(() => {
    setExporting(true);
    setTimeout(() => {
      try {
        const blob = exportToSTEP(cadResult.allGeoms, `SUV_${activePresetId}`);
        triggerDownload(blob, `SUV_${activePresetId}_${metrics.L}mm.step`);
      } finally {
        setExporting(false);
      }
    }, 50);
  }, [cadResult, activePresetId, metrics.L]);

  const handleExportSTL = useCallback(() => {
    setExporting(true);
    setTimeout(() => {
      try {
        const blob = exportToSTL(cadResult.allGeoms);
        triggerDownload(blob, `SUV_${activePresetId}_${metrics.L}mm.stl`);
      } finally {
        setExporting(false);
      }
    }, 50);
  }, [cadResult, activePresetId, metrics.L]);

  const activePreset = SUV_PRESETS[activePresetId] || SUV_PRESETS.crossover;

  return (
    <div className="relative w-full h-full bg-[#eef2f7] overflow-hidden select-none">
      {/* Fullscreen 3D Studio Viewport */}
      <SceneViewport
        cadResult={cadResult}
        params={params}
        viewOptions={viewOptions}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
      />

      {/* Top-Center Floating Camera Pill Bar */}
      <CameraBar activeView={cameraPreset} onSelectView={handleSelectCamera} />

      {/* Left Floating Control Panel (4 Tabs) */}
      <ControlPanel
        activePresetId={activePresetId}
        params={params}
        viewOptions={viewOptions}
        onSelectPreset={handleSelectPreset}
        onParamChange={handleParamChange}
        onViewOptionChange={handleViewOptionChange}
        onExportSTEP={handleExportSTEP}
        onExportSTL={handleExportSTL}
        exporting={exporting}
      />

      {/* Top-Right 2D Live Technical Blueprint */}
      <Blueprint2D evaluator={cadResult.evaluator} params={params} metrics={metrics} />

      {/* Bottom-Right Dark Engineering Metrics Card */}
      <MetricsCard
        metrics={metrics}
        presetBadge={activePreset.badge}
        triangleCount={cadResult.triCount}
      />
    </div>
  );
}
