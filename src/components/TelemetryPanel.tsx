import React from 'react';
import type { CavityPhysics } from '../physics/resonator';
import { SectionInfoButton } from './SectionInfoButton';

interface TelemetryPanelProps {
  physics: CavityPhysics;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({ physics }) => {
  const statusTone =
    physics.status === 'STABLE'
      ? 'text-emerald-400'
      : physics.status === 'MARGINALLY STABLE'
      ? 'text-amber-400'
      : 'text-rose-400';

  const statusGlyph =
    physics.status === 'STABLE'
      ? '●'
      : physics.status === 'MARGINALLY STABLE'
      ? '▲'
      : '✖';

  const renderBeamVal = (val: number | null, decimals: number, unit: string) => {
    if (val === null || !Number.isFinite(val)) {
      return (
        <span className="text-xs font-mono text-rose-300/90">
          N/A (Mode Unconfined)
        </span>
      );
    }
    return (
      <span className="font-mono tabular-nums text-lg font-semibold text-slate-100">
        {val.toFixed(decimals)}
        <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
      </span>
    );
  };

  return (
    <section id="telemetry" className="lab-panel rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold tracking-tight text-slate-100">
            Gaussian Beam &amp; Stability Telemetry
          </h2>
          <SectionInfoButton
            title="Gaussian Beam & Stability Telemetry"
            summary="Live unit-converted analytical readouts for the fundamental TEM₀₀ laser mode derived from exact self-consistent ABCD resonator equations."
            points={[
              'w₀ is the minimum 1/e² beam waist radius (in mm) located at axial position z₀ from mirror M1.',
              'w₁ and w₂ give exact spot radii incident on M1 and M2 to verify mirror aperture clearance and damage thresholds.',
              'z_R (Rayleigh range) is the distance over which beam area doubles; FSR (c/2L) gives axial longitudinal mode spacing.',
              'Displays "N/A (Mode Unconfined)" in unstable or plane-parallel/concentric singularities to prevent invalid NaN values.',
            ]}
            formula="z_R = π·w₀² / λ   ·   w(z) = w₀·√(1 + ((z−z₀)/z_R)²)"
          />
        </div>
        <span className={`text-xs font-mono font-semibold ${statusTone}`}>
          {statusGlyph} {physics.status}
        </span>
      </div>

      {/* Stability Parameters Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 py-4 border-b border-slate-800/70">
        <div>
          <div className="text-[11px] font-medium text-slate-400">Mirror 1 Factor g₁</div>
          <div className="font-mono tabular-nums text-lg font-semibold text-slate-100 mt-1">
            {physics.g1.toFixed(3)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">Mirror 2 Factor g₂</div>
          <div className="font-mono tabular-nums text-lg font-semibold text-slate-100 mt-1">
            {physics.g2.toFixed(3)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">Stability S = g₁g₂</div>
          <div className={`font-mono tabular-nums text-lg font-semibold mt-1 ${statusTone}`}>
            {physics.S.toFixed(4)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">Resonator Class</div>
          <div className="text-sm font-medium text-slate-100 mt-1.5 leading-snug">
            {physics.geometry}
          </div>
        </div>
      </div>

      {/* Gaussian TEM00 Mode Parameters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-5 py-4 border-b border-slate-800/70">
        <div>
          <div className="text-[11px] font-medium text-slate-400">Beam Waist w₀</div>
          <div className="mt-1">{renderBeamVal(physics.w0_mm, 3, 'mm')}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">Mirror 1 Spot w₁</div>
          <div className="mt-1">{renderBeamVal(physics.w1_mm, 3, 'mm')}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">Mirror 2 Spot w₂</div>
          <div className="mt-1">{renderBeamVal(physics.w2_mm, 3, 'mm')}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">Waist Location z₀</div>
          <div className="mt-1">{renderBeamVal(physics.z0_cm, 2, 'cm')}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">Rayleigh Range z_R</div>
          <div className="mt-1">{renderBeamVal(physics.zR_cm, 2, 'cm')}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">Half-Angle Div. θ</div>
          <div className="mt-1">{renderBeamVal(physics.divergence_mrad, 3, 'mrad')}</div>
        </div>
      </div>

      {/* Secondary Cavity Spectroscopy Row */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-3.5 text-xs font-mono tabular-nums text-slate-400">
        <span>
          FSR (c/2L): <strong className="text-slate-200 font-medium">{physics.fsr_MHz.toFixed(2)} MHz</strong>
        </span>
        <span>
          Single-Pass Gouy Phase:{' '}
          <strong className="text-slate-200 font-medium">
            {physics.gouyPhase_deg !== null ? `${physics.gouyPhase_deg.toFixed(1)}°` : 'N/A'}
          </strong>
        </span>
        <span>
          λ: <strong className="text-slate-200 font-medium">{physics.wavelength.label}</strong>
        </span>
      </div>
    </section>
  );
};
