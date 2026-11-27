import React from 'react';
import { Minus, Plus } from 'lucide-react';
import {
  type CavityConfig,
  WAVELENGTH_PRESETS,
  type WavelengthKey,
} from '../physics/resonator';
import { SectionInfoButton } from './SectionInfoButton';

interface ControlsPanelProps {
  config: CavityConfig;
  onChange: (next: CavityConfig) => void;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({ config, onChange }) => {
  const updateLength = (value: number) => {
    const clamped = Math.max(5, Math.min(150, Math.round(value)));
    onChange({ ...config, L: clamped });
  };

  const updateR1 = (value: number) => {
    const clamped = Math.max(10, Math.min(300, Math.round(value)));
    onChange({ ...config, R1: clamped, isR1Flat: false });
  };

  const updateR2 = (value: number) => {
    const clamped = Math.max(10, Math.min(300, Math.round(value)));
    onChange({ ...config, R2: clamped, isR2Flat: false });
  };

  const toggleR1Flat = () => {
    onChange({ ...config, isR1Flat: !config.isR1Flat });
  };

  const toggleR2Flat = () => {
    onChange({ ...config, isR2Flat: !config.isR2Flat });
  };

  const selectWavelength = (wavelengthKey: WavelengthKey) => {
    onChange({ ...config, wavelengthKey });
  };

  return (
    <section className="lab-panel rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold tracking-tight text-slate-100">
            Resonator Geometry &amp; Spectral Controls
          </h2>
          <SectionInfoButton
            title="Resonator Geometry & Spectral Controls"
            summary="Adjust the physical dimensions and emission line of the two-mirror optical cavity in real time to observe how stability and TEM₀₀ beam geometry respond."
            points={[
              'Wavelength (λ) scales beam waist size (w₀ ∝ √λ) without changing geometric stability (g₁, g₂).',
              'Cavity Length (L) moves the operating point across the stability diagram and sets mode spacing (FSR = c/2L).',
              'Mirror Radii (R₁, R₂) control wavefront refocusing; toggling Flat (∞) sets g = 1 for plano-concave or Fabry-Pérot cavities.',
            ]}
            formula="g₁ = 1 − L/R₁   ·   g₂ = 1 − L/R₂"
          />
        </div>
        <span className="text-xs font-mono text-slate-400">
          Micrometer step: 1 cm (10 mm)
        </span>
      </div>

      {/* Wavelength Selector */}
      <div className="py-5 border-b border-slate-800/70">
        <div className="flex items-baseline justify-between mb-3">
          <label className="text-xs font-medium text-slate-300">
            Laser Wavelength (λ)
          </label>
          <span className="text-xs font-mono text-slate-400">
            Select emission line
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" role="radiogroup" aria-label="Wavelength presets">
          {WAVELENGTH_PRESETS.map((preset) => {
            const active = config.wavelengthKey === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => selectWavelength(preset.key)}
                className={`group relative flex flex-col items-start px-3 py-2.5 rounded-lg text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200 ${
                  active
                    ? 'bg-slate-800/90 text-white'
                    : 'bg-slate-900/50 text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
                style={
                  active
                    ? {
                        boxShadow: `inset 0 0 0 1px ${preset.color}, 0 0 16px -4px rgba(${preset.rgb}, 0.45)`,
                      }
                    : {
                        boxShadow: 'inset 0 0 0 1px rgba(148, 163, 184, 0.14)',
                      }
                }
              >
                <span
                  className="block w-full h-[2px] rounded-full mb-2 transition-opacity"
                  style={{
                    backgroundColor: preset.color,
                    opacity: active ? 1 : 0.45,
                  }}
                />
                <span className="font-mono tabular-nums text-xs font-semibold whitespace-nowrap">
                  {preset.label}
                </span>
                <span className="text-[11px] text-slate-400 truncate w-full mt-0.5">
                  {preset.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Parameter Sliders */}
      <div className="pt-5 space-y-6">
        {/* Cavity Length L */}
        <div>
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <label htmlFor="slider-length" className="text-sm font-medium text-slate-200">
              Cavity Length <span className="font-mono text-slate-400">L</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateLength(config.L - 1)}
                disabled={config.L <= 5}
                aria-label="Decrease cavity length by 1 cm"
                className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 disabled:opacity-35 transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="min-w-[76px] text-right font-mono tabular-nums text-sm font-semibold text-white">
                {config.L} <span className="text-xs font-normal text-slate-400">cm</span>
              </span>
              <button
                type="button"
                onClick={() => updateLength(config.L + 1)}
                disabled={config.L >= 150}
                aria-label="Increase cavity length by 1 cm"
                className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 disabled:opacity-35 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <input
            id="slider-length"
            type="range"
            min={5}
            max={150}
            step={1}
            value={config.L}
            onChange={(e) => updateLength(Number(e.target.value))}
            className="optical-slider w-full"
          />
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 mt-1.5">
            <span>5 cm</span>
            <span>50 cm</span>
            <span>100 cm</span>
            <span>150 cm</span>
          </div>
        </div>

        {/* Mirror 1 Radius R1 */}
        <div className="pt-5 border-t border-slate-800/70">
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <label htmlFor="slider-r1" className="text-sm font-medium text-slate-200">
              Mirror 1 Radius <span className="font-mono text-slate-400">R₁</span>
            </label>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleR1Flat}
                aria-pressed={config.isR1Flat}
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200 ${
                  config.isR1Flat
                    ? 'bg-slate-100 text-slate-950 font-semibold'
                    : 'bg-slate-900/80 text-slate-300 border border-slate-700/80 hover:border-slate-500 hover:text-white'
                }`}
              >
                Flat (∞)
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateR1(config.R1 - 1)}
                  disabled={config.isR1Flat || config.R1 <= 10}
                  aria-label="Decrease R1 by 1 cm"
                  className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 disabled:opacity-35 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="min-w-[76px] text-right font-mono tabular-nums text-sm font-semibold text-white">
                  {config.isR1Flat ? (
                    '∞ cm'
                  ) : (
                    <>
                      {config.R1} <span className="text-xs font-normal text-slate-400">cm</span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => updateR1(config.R1 + 1)}
                  disabled={config.isR1Flat || config.R1 >= 300}
                  aria-label="Increase R1 by 1 cm"
                  className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 disabled:opacity-35 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
          <input
            id="slider-r1"
            type="range"
            min={10}
            max={300}
            step={1}
            disabled={config.isR1Flat}
            value={config.R1}
            onChange={(e) => updateR1(Number(e.target.value))}
            className="optical-slider w-full"
          />
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 mt-1.5">
            <span>10 cm</span>
            <span>100 cm</span>
            <span>200 cm</span>
            <span>300 cm</span>
          </div>
        </div>

        {/* Mirror 2 Radius R2 */}
        <div className="pt-5 border-t border-slate-800/70">
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <label htmlFor="slider-r2" className="text-sm font-medium text-slate-200">
              Mirror 2 Radius <span className="font-mono text-slate-400">R₂</span>
            </label>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleR2Flat}
                aria-pressed={config.isR2Flat}
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200 ${
                  config.isR2Flat
                    ? 'bg-slate-100 text-slate-950 font-semibold'
                    : 'bg-slate-900/80 text-slate-300 border border-slate-700/80 hover:border-slate-500 hover:text-white'
                }`}
              >
                Flat (∞)
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateR2(config.R2 - 1)}
                  disabled={config.isR2Flat || config.R2 <= 10}
                  aria-label="Decrease R2 by 1 cm"
                  className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 disabled:opacity-35 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="min-w-[76px] text-right font-mono tabular-nums text-sm font-semibold text-white">
                  {config.isR2Flat ? (
                    '∞ cm'
                  ) : (
                    <>
                      {config.R2} <span className="text-xs font-normal text-slate-400">cm</span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => updateR2(config.R2 + 1)}
                  disabled={config.isR2Flat || config.R2 >= 300}
                  aria-label="Increase R2 by 1 cm"
                  className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 disabled:opacity-35 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
          <input
            id="slider-r2"
            type="range"
            min={10}
            max={300}
            step={1}
            disabled={config.isR2Flat}
            value={config.R2}
            onChange={(e) => updateR2(Number(e.target.value))}
            className="optical-slider w-full"
          />
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 mt-1.5">
            <span>10 cm</span>
            <span>100 cm</span>
            <span>200 cm</span>
            <span>300 cm</span>
          </div>
        </div>
      </div>
    </section>
  );
};
