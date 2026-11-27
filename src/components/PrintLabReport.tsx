import React from 'react';
import { type CavityPhysics, formatMetric } from '../physics/resonator';
import type { DiagnosticReport, VivaQuestion } from './ExaminerPanel';

interface PrintLabReportProps {
  physics: CavityPhysics;
  diagnosis: DiagnosticReport | null;
  vivaQuestions: VivaQuestion[] | null;
  benchSnapshot: string | null;
  stabilitySnapshot: string | null;
}

export const PrintLabReport: React.FC<PrintLabReportProps> = ({
  physics,
  diagnosis,
  vivaQuestions,
  benchSnapshot,
  stabilitySnapshot,
}) => {
  const timestamp = new Date().toLocaleString();

  return (
    <div className="print-only bg-white text-slate-900 p-2 font-sans">
      <header className="border-b-2 border-slate-900 pb-3 mb-5 flex items-end justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950">
            OptiCavity AI — Laser Resonator Diagnostic Lab Report
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Resonator Stability &amp; Gaussian TEM₀₀ Beam Characterization
          </p>
        </div>
        <div className="text-right font-mono text-[11px] text-slate-600">
          <div>Generated: {timestamp}</div>
          <div className="font-semibold text-slate-900">
            Status: {physics.status} ({physics.geometry})
          </div>
        </div>
      </header>

      {/* Canvas Snapshots */}
      {(benchSnapshot || stabilitySnapshot) && (
        <section className="grid grid-cols-12 gap-4 mb-5">
          {benchSnapshot && (
            <div className="col-span-8">
              <div className="text-[11px] font-semibold text-slate-700 mb-1">
                Optical Bench Simulation
              </div>
              <img
                src={benchSnapshot}
                alt="Optical bench resonator simulation snapshot"
                className="w-full rounded border border-slate-300"
              />
            </div>
          )}
          {stabilitySnapshot && (
            <div className="col-span-4">
              <div className="text-[11px] font-semibold text-slate-700 mb-1">
                g₁–g₂ Stability Diagram
              </div>
              <img
                src={stabilitySnapshot}
                alt="g1-g2 stability diagram snapshot"
                className="w-full rounded border border-slate-300"
              />
            </div>
          )}
        </section>
      )}

      {/* Telemetry Parameter Table */}
      <section className="mb-5">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-300 pb-1 mb-2.5">
          1. Cavity Configuration &amp; Computed Telemetry
        </h2>
        <table className="w-full text-xs border-collapse font-mono tabular-nums">
          <tbody>
            <tr className="border-b border-slate-200">
              <td className="py-1.5 text-slate-600">Cavity Length (L)</td>
              <td className="py-1.5 font-semibold">{physics.L_cm} cm ({physics.L_cm * 10} mm)</td>
              <td className="py-1.5 text-slate-600">Wavelength (λ)</td>
              <td className="py-1.5 font-semibold">
                {physics.wavelength.label} ({physics.wavelength.medium})
              </td>
            </tr>
            <tr className="border-b border-slate-200">
              <td className="py-1.5 text-slate-600">Mirror 1 Radius (R₁)</td>
              <td className="py-1.5 font-semibold">
                {physics.R1_cm === null ? 'Flat (∞)' : `${physics.R1_cm} cm`}
              </td>
              <td className="py-1.5 text-slate-600">Mirror 2 Radius (R₂)</td>
              <td className="py-1.5 font-semibold">
                {physics.R2_cm === null ? 'Flat (∞)' : `${physics.R2_cm} cm`}
              </td>
            </tr>
            <tr className="border-b border-slate-200">
              <td className="py-1.5 text-slate-600">g-Parameters (g₁, g₂)</td>
              <td className="py-1.5 font-semibold">
                g₁ = {physics.g1.toFixed(4)}, g₂ = {physics.g2.toFixed(4)}
              </td>
              <td className="py-1.5 text-slate-600">Stability Product (S = g₁g₂)</td>
              <td className="py-1.5 font-semibold">{physics.S.toFixed(4)}</td>
            </tr>
            <tr className="border-b border-slate-200">
              <td className="py-1.5 text-slate-600">Beam Waist Radius (w₀)</td>
              <td className="py-1.5 font-semibold">{formatMetric(physics.w0_mm, 4, 'mm')}</td>
              <td className="py-1.5 text-slate-600">Waist Position (z₀)</td>
              <td className="py-1.5 font-semibold">{formatMetric(physics.z0_cm, 2, 'cm')}</td>
            </tr>
            <tr className="border-b border-slate-200">
              <td className="py-1.5 text-slate-600">Mirror Spot Sizes (w₁, w₂)</td>
              <td className="py-1.5 font-semibold">
                {physics.modeConfined && physics.w1_mm !== null && physics.w2_mm !== null
                  ? `w₁ = ${physics.w1_mm.toFixed(4)} mm, w₂ = ${physics.w2_mm.toFixed(4)} mm`
                  : 'N/A (Mode Unconfined)'}
              </td>
              <td className="py-1.5 text-slate-600">Rayleigh Range (z_R)</td>
              <td className="py-1.5 font-semibold">{formatMetric(physics.zR_cm, 2, 'cm')}</td>
            </tr>
            <tr>
              <td className="py-1.5 text-slate-600">Half-Angle Divergence (θ)</td>
              <td className="py-1.5 font-semibold">
                {formatMetric(physics.divergence_mrad, 3, 'mrad')}
              </td>
              <td className="py-1.5 text-slate-600">Free Spectral Range (FSR)</td>
              <td className="py-1.5 font-semibold">{physics.fsr_MHz.toFixed(2)} MHz</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Analytical Equations Reference */}
      <section className="mb-5">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-300 pb-1 mb-2">
          2. Governing Analytical Relations
        </h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] font-mono text-slate-800">
          <div>g₁ = 1 − L / R₁, &nbsp; g₂ = 1 − L / R₂</div>
          <div>Stability Criterion: 0 &lt; g₁·g₂ &lt; 1</div>
          <div>w₀² = (L·λ / π) · √(g₁g₂(1 − g₁g₂)) / |g₁ + g₂ − 2g₁g₂|</div>
          <div>z₀ = L · g₂(1 − g₁) / (g₁ + g₂ − 2g₁g₂)</div>
          <div>z_R = π·w₀² / λ</div>
          <div>w(z) = w₀ · √(1 + ((z − z₀) / z_R)²)</div>
        </div>
      </section>

      {/* AI Diagnostic Report */}
      {diagnosis && (
        <section className="mb-5">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-300 pb-1 mb-2">
            3. AI Optics Examiner — Engineering Diagnosis (Sensitivity Risk: {diagnosis.riskLevel})
          </h2>
          <div className="space-y-2.5 text-xs leading-relaxed text-slate-800">
            <div>
              <strong className="text-slate-950">1. Cavity Classification &amp; Physics Summary: </strong>
              {diagnosis.classificationSummary}
            </div>
            <div>
              <strong className="text-slate-950">2. Real-World Alignment Sensitivity: </strong>
              {diagnosis.alignmentSensitivity}
            </div>
            <div>
              <strong className="text-slate-950">3. Millimeter Optimization Adjustment: </strong>
              {diagnosis.optimizationRecommendation}
            </div>
          </div>
        </section>
      )}

      {/* Viva Questions */}
      {vivaQuestions && vivaQuestions.length > 0 && (
        <section>
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-300 pb-1 mb-2">
            4. Laser Physics Viva Examination Q&amp;A
          </h2>
          <div className="space-y-2.5 text-xs leading-relaxed text-slate-800">
            {vivaQuestions.map((q, i) => (
              <div key={i}>
                <div className="font-semibold text-slate-950">
                  Q{i + 1} ({q.topic}): {q.question}
                </div>
                <div className="mt-0.5 text-slate-700">
                  <strong>Answer:</strong> {q.answer}{' '}
                  {q.equationHint && <span className="font-mono">[{q.equationHint}]</span>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
