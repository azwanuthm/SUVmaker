import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Download, RotateCcw, Box, Layers } from 'lucide-react';
import { SUV_PRESETS } from '../config/presets.js';
import { PARAM_LIMITS } from '../config/limits.js';

function SliderField({ name, value, onChange }) {
  const lim = PARAM_LIMITS[name];
  if (!lim) return null;
  const formatted =
    lim.step < 0.1
      ? value.toFixed(3)
      : lim.step < 1
      ? value.toFixed(1)
      : Math.round(value);

  return (
    <div className="mb-2.5">
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-slate-600 font-medium">{lim.label}</span>
        <span className="font-mono font-semibold text-slate-900">
          {formatted} {lim.unit !== 'nisbah' && lim.unit !== 'indeks' ? lim.unit : ''}
        </span>
      </div>
      <input
        type="range"
        min={lim.min}
        max={lim.max}
        step={lim.step}
        value={value}
        onChange={(e) => onChange(name, parseFloat(e.target.value))}
      />
    </div>
  );
}

function ToggleField({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between py-1.5 cursor-pointer select-none">
      <span className="text-[11px] font-medium text-slate-700">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
      />
    </label>
  );
}

function Accordion({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-slate-100 pt-2.5 mt-2.5">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between text-xs font-bold text-slate-800 mb-2 hover:text-blue-600 transition-colors"
      >
        <span>{title}</span>
        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
      </button>
      {open && <div className="pt-0.5">{children}</div>}
    </div>
  );
}

const TABS = [
  { id: 'proporsi', label: '1. Proporsi' },
  { id: 'ukiran', label: '2. Ukiran' },
  { id: 'perincian', label: '3. Perincian' },
  { id: 'eksport', label: '4. Eksport' },
];

const BODY_COLORS = [
  { name: 'Biru Studio', hex: '#2563eb' },
  { name: 'Kelabu Titanium', hex: '#475569' },
  { name: 'Hijau Off-Road', hex: '#3f6212' },
  { name: 'Merah Sport', hex: '#b91c1c' },
  { name: 'Putih Mutiara', hex: '#e2e8f0' },
  { name: 'Hitam Obsidian', hex: '#1e293b' },
];

export default function ControlPanel({
  activePresetId,
  params,
  viewOptions,
  onSelectPreset,
  onParamChange,
  onViewOptionChange,
  onExportSTEP,
  onExportSTL,
  exporting,
}) {
  const [activeTab, setActiveTab] = useState('proporsi');
  const activePreset = SUV_PRESETS[activePresetId] || SUV_PRESETS.crossover;

  return (
    <aside className="fixed top-4 bottom-4 left-4 z-20 w-[330px] bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-100">
        <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md mb-1.5">
          <span>SUV 2-BOX • CAD BERPARAMETER</span>
        </div>
        <h1 className="text-base font-bold text-slate-900 leading-tight">
          Penjana Badan SUV 3D
        </h1>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Ukiran aerodinamik, ruang tayar & eksport STEP / STL
        </p>

        {/* 4-Tab Segmented Navigation */}
        <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl mt-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`py-1.5 px-1 rounded-lg text-[10.5px] font-semibold transition-all ${
                activeTab === t.id
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto cad-scroll px-4 py-3">
        {activeTab === 'proporsi' && (
          <div>
            <div className="text-xs font-bold text-slate-800 mb-2">
              1. Pratetap Rujukan Industri
            </div>
            <div className="grid grid-cols-2 gap-1.5 mb-2">
              {Object.values(SUV_PRESETS).map((pr) => {
                const isSelected = pr.id === activePresetId;
                return (
                  <button
                    key={pr.id}
                    onClick={() => onSelectPreset(pr.id)}
                    className={`text-left px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition-all ${
                      isSelected
                        ? 'bg-blue-50 border-blue-400 text-blue-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {pr.name}
                  </button>
                );
              })}
            </div>
            <p className="text-[10.5px] text-slate-500 leading-relaxed bg-slate-50 rounded-xl p-2.5 border border-slate-100 mb-3">
              {activePreset.shortDesc}
            </p>

            <Accordion title="2. Dimensi Kotak Utama" defaultOpen={true}>
              <SliderField name="L" value={params.L} onChange={onParamChange} />
              <SliderField name="W" value={params.W} onChange={onParamChange} />
              <SliderField name="H" value={params.H} onChange={onParamChange} />
              <SliderField name="hg" value={params.hg} onChange={onParamChange} />
            </Accordion>

            <Accordion title="3. Jarak Roda & Sudut Off-Road" defaultOpen={true}>
              <SliderField name="wheelbaseRatio" value={params.wheelbaseRatio} onChange={onParamChange} />
              <SliderField name="frontOverhangShare" value={params.frontOverhangShare} onChange={onParamChange} />
              <SliderField name="approachAngle" value={params.approachAngle} onChange={onParamChange} />
              <SliderField name="departureAngle" value={params.departureAngle} onChange={onParamChange} />
            </Accordion>
          </div>
        )}

        {activeTab === 'ukiran' && (
          <div>
            <Accordion title="1. Siluet & Rumah Kaca" defaultOpen={true}>
              <SliderField name="hoodRatio" value={params.hoodRatio} onChange={onParamChange} />
              <SliderField name="roofRatio" value={params.roofRatio} onChange={onParamChange} />
              <SliderField name="windshieldAngle" value={params.windshieldAngle} onChange={onParamChange} />
              <SliderField name="rearGlassAngle" value={params.rearGlassAngle} onChange={onParamChange} />
              <SliderField name="roofCrown" value={params.roofCrown} onChange={onParamChange} />
            </Accordion>

            <Accordion title="2. Otot Sisi & Bahu Badan" defaultOpen={true}>
              <SliderField name="beltlineRatio" value={params.beltlineRatio} onChange={onParamChange} />
              <SliderField name="beltlineRake" value={params.beltlineRake} onChange={onParamChange} />
              <SliderField name="tumblehome" value={params.tumblehome} onChange={onParamChange} />
              <SliderField name="shoulderShelf" value={params.shoulderShelf} onChange={onParamChange} />
              <SliderField name="rearHaunch" value={params.rearHaunch} onChange={onParamChange} />
              <SliderField name="rockerTuckIn" value={params.rockerTuckIn} onChange={onParamChange} />
              <SliderField name="doorScallop" value={params.doorScallop} onChange={onParamChange} />
            </Accordion>

            <Accordion title="3. Muncung, Ekor & Ketegangan" defaultOpen={false}>
              <SliderField name="grilleTilt" value={params.grilleTilt} onChange={onParamChange} />
              <SliderField name="noseHeightRatio" value={params.noseHeightRatio} onChange={onParamChange} />
              <SliderField name="hoodAngle" value={params.hoodAngle} onChange={onParamChange} />
              <div className="mb-2.5">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Gaya Rabung Hud (Power Dome)
                </label>
                <select
                  value={params.hoodStyle}
                  onChange={(e) => onParamChange('hoodStyle', e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
                >
                  <option value="flat">Rata Klasik</option>
                  <option value="dome">Power Dome Tengah</option>
                  <option value="dual">Dua Rabung Off-Road</option>
                </select>
              </div>
              <SliderField name="frontTaper" value={params.frontTaper} onChange={onParamChange} />
              <SliderField name="rearTaper" value={params.rearTaper} onChange={onParamChange} />
              <SliderField name="edgeSharpness" value={params.edgeSharpness} onChange={onParamChange} />
            </Accordion>
          </div>
        )}

        {activeTab === 'perincian' && (
          <div>
            <Accordion title="1. Ruang Tayar & Fender Flare" defaultOpen={true}>
              <div className="mb-2.5">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Bentuk Potongan Ruang Tayar
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'round', label: 'Bulat Klasik' },
                    { id: 'trapezoid', label: 'Trapezoid SUV' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => onParamChange('wheelArchShape', opt.id)}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold border ${
                        params.wheelArchShape === opt.id
                          ? 'bg-blue-50 border-blue-400 text-blue-700'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <SliderField name="wheelArchDiameter" value={params.wheelArchDiameter} onChange={onParamChange} />
              <SliderField name="wheelArchDepth" value={params.wheelArchDepth} onChange={onParamChange} />
              <SliderField name="fenderFlareWidth" value={params.fenderFlareWidth} onChange={onParamChange} />
              <SliderField name="fenderFlareThickness" value={params.fenderFlareThickness} onChange={onParamChange} />
            </Accordion>

            <Accordion title="2. Wajah Hadapan & Sisi" defaultOpen={true}>
              <div className="mb-2.5">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Bentuk Gril Hadapan
                </label>
                <select
                  value={params.grilleStyle}
                  onChange={(e) => onParamChange('grilleStyle', e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
                >
                  <option value="boxy">Petak Lasak (Off-Road)</option>
                  <option value="hexagon">Heksagon Moden</option>
                  <option value="trapezoid">Trapezoid Sport</option>
                </select>
              </div>
              <SliderField name="grilleDepth" value={params.grilleDepth} onChange={onParamChange} />
              <ToggleField
                label="Kening Lampu Utama"
                checked={params.headlightBrow}
                onChange={(v) => onParamChange('headlightBrow', v)}
              />
              <ToggleField
                label="Plat Pelindung Hadapan (Skid Plate)"
                checked={params.frontSkidPlate}
                onChange={(v) => onParamChange('frontSkidPlate', v)}
              />
              <ToggleField
                label="Lekukan Kaca Rumah Kaca"
                checked={params.glassRecess}
                onChange={(v) => onParamChange('glassRecess', v)}
              />
              <ToggleField
                label="Jalur Pelindung Sisi (Cladding)"
                checked={params.sideSillCladding}
                onChange={(v) => onParamChange('sideSillCladding', v)}
              />
            </Accordion>

            <Accordion title="3. Bumbung & Bahagian Belakang" defaultOpen={false}>
              <div className="mb-2.5">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Rel Bumbung (Roof Rails)
                </label>
                <select
                  value={params.roofRails}
                  onChange={(e) => onParamChange('roofRails', e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
                >
                  <option value="none">Tiada</option>
                  <option value="flush">Flush (Rapat Bumbung)</option>
                  <option value="raised">Raised (Terangkat)</option>
                </select>
              </div>
              {params.roofRails !== 'none' && (
                <SliderField name="roofRailHeight" value={params.roofRailHeight} onChange={onParamChange} />
              )}
              <SliderField name="roofSpoilerLength" value={params.roofSpoilerLength} onChange={onParamChange} />
              <ToggleField
                label="Antena Sirip Jerung (Shark Fin)"
                checked={params.sharkFin}
                onChange={(v) => onParamChange('sharkFin', v)}
              />
              <div className="my-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Gaya Lampu Belakang
                </label>
                <select
                  value={params.taillightStyle}
                  onChange={(e) => onParamChange('taillightStyle', e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
                >
                  <option value="bar">Jalur Penuh (Full-Width LED Bar)</option>
                  <option value="split">Berasingan Kiri-Kanan</option>
                </select>
              </div>
              <ToggleField
                label="Lekukan Plat Nombor Belakang"
                checked={params.tailgatePocket}
                onChange={(v) => onParamChange('tailgatePocket', v)}
              />
              <SliderField name="diffuserFins" value={params.diffuserFins} onChange={onParamChange} />
              <ToggleField
                label="Bekas Tayar Simpanan Belakang"
                checked={params.spareTirePod}
                onChange={(v) => onParamChange('spareTirePod', v)}
              />
            </Accordion>
          </div>
        )}

        {activeTab === 'eksport' && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>Mod Paparan Studio</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 mb-3">
                {[
                  { id: 'metallic', label: 'Metalik' },
                  { id: 'clay', label: 'Tanah Liat' },
                  { id: 'wireframe', label: 'Wireframe' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onViewOptionChange('materialMode', m.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold border ${
                      viewOptions.materialMode === m.id
                        ? 'bg-blue-50 border-blue-400 text-blue-700'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {viewOptions.materialMode === 'metallic' && (
                <div className="flex items-center gap-2 mb-3">
                  {BODY_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      title={c.name}
                      onClick={() => onViewOptionChange('bodyColor', c.hex)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        viewOptions.bodyColor === c.hex
                          ? 'border-blue-500 scale-110 shadow-sm'
                          : 'border-white shadow'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              )}

              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <ToggleField
                  label="Tunjuk Bayangan Tayar (Ghost Wheels)"
                  checked={viewOptions.showGhostWheels}
                  onChange={(v) => onViewOptionChange('showGhostWheels', v)}
                />
                <ToggleField
                  label="Tunjuk Garisan Sudut Off-Road"
                  checked={viewOptions.showOffroadGuides}
                  onChange={(v) => onViewOptionChange('showOffroadGuides', v)}
                />
                <ToggleField
                  label="Tunjuk Satah Simetri (Z = 0)"
                  checked={viewOptions.showSymmetryPlane}
                  onChange={(v) => onViewOptionChange('showSymmetryPlane', v)}
                />
                <ToggleField
                  label="Putaran Automatik (Turntable)"
                  checked={viewOptions.autoRotate}
                  onChange={(v) => onViewOptionChange('autoRotate', v)}
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <div className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-blue-600" />
                <span>Eksport Fail Kejuruteraan (Skala 1:1 mm)</span>
              </div>
              <p className="text-[10.5px] text-slate-500 mb-3 leading-relaxed">
                Fail dieksport dalam unit milimeter (mm) untuk terus dibuka di SolidWorks, Fusion 360, FreeCAD, ANSYS atau perisian cetakan 3D. Bayangan tayar tidak disertakan dalam pepejal badan.
              </p>

              <div className="space-y-2">
                <button
                  onClick={onExportSTEP}
                  disabled={exporting}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{exporting ? 'Menjana Fail CAD...' : 'Muat Turun .STEP (AP214 CAD)'}</span>
                </button>

                <button
                  onClick={onExportSTL}
                  disabled={exporting}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Muat Turun .STL (3D Print / CFD)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer quick action */}
      <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
        <button
          onClick={() => onSelectPreset(activePresetId)}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Tetap Semula Pratetap</span>
        </button>
        <button
          onClick={onExportSTEP}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700"
        >
          <Download className="w-3.5 h-3.5" />
          <span>STEP</span>
        </button>
      </div>
    </aside>
  );
}
