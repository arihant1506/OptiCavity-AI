import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CAVITY_PRESETS,
  type CavityConfig,
  calculateCavityPhysics,
} from './physics/resonator';
import { OpticalBenchCanvas } from './components/OpticalBenchCanvas';
import { StabilityChartCanvas } from './components/StabilityChartCanvas';
import { ControlsPanel } from './components/ControlsPanel';
import { TelemetryPanel } from './components/TelemetryPanel';
import {
  type DiagnosticReport,
  ExaminerPanel,
  type VivaQuestion,
} from './components/ExaminerPanel';
import { PrintLabReport } from './components/PrintLabReport';
import { SectionInfoButton } from './components/SectionInfoButton';
import { UpcomingFeaturesPanel } from './components/UpcomingFeaturesPanel';

function isPresetMatch(config: CavityConfig, presetConfig: CavityConfig): boolean {
  return (
    config.L === presetConfig.L &&
    config.isR1Flat === presetConfig.isR1Flat &&
    config.isR2Flat === presetConfig.isR2Flat &&
    (config.isR1Flat || config.R1 === presetConfig.R1) &&
    (config.isR2Flat || config.R2 === presetConfig.R2) &&
    config.wavelengthKey === presetConfig.wavelengthKey
  );
}

export default function App() {
  const [config, setConfig] = useState<CavityConfig>(CAVITY_PRESETS[0].config);
  const [diagnosis, setDiagnosis] = useState<DiagnosticReport | null>(null);
  const [vivaQuestions, setVivaQuestions] = useState<VivaQuestion[] | null>(null);
  const [benchSnapshot, setBenchSnapshot] = useState<string | null>(null);
  const [stabilitySnapshot, setStabilitySnapshot] = useState<string | null>(null);

  const benchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stabilityCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const physics = useMemo(() => calculateCavityPhysics(config), [config]);

  // Synchronize CSS custom properties with active laser wavelength color
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--laser-color', physics.wavelength.color);
    root.style.setProperty('--laser-rgb', physics.wavelength.rgb);
  }, [physics.wavelength]);

  const handleExportLabReport = () => {
    try {
      if (benchCanvasRef.current) {
        setBenchSnapshot(benchCanvasRef.current.toDataURL('image/png'));
      }
      if (stabilityCanvasRef.current) {
        setStabilitySnapshot(stabilityCanvasRef.current.toDataURL('image/png'));
      }
    } catch {
      // Proceed to print even if canvas snapshot capture is unavailable
    }
    // Give React one animation frame to mount updated snapshot data URLs into print layout
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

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

  return (
    <>
      <div className="no-print min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
        {/* Subtle spectral top hairline matching active wavelength */}
        <div
          className="h-[2px] w-full transition-colors duration-200"
          style={{
            background: `linear-gradient(90deg, transparent 0%, rgba(${physics.wavelength.rgb}, 0.85) 50%, transparent 100%)`,
          }}
        />

        {/* Top Bar Contract: 3 zones, single-row, gap-8 */}
        <header className="sticky top-0 z-30 bg-[#070B14]/90 backdrop-blur-md border-b border-slate-800/80">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
            <a
              href="#bench"
              className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              OptiCavity AI
            </a>

            <nav
              aria-label="Primary lab sections"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
            >
              <a
                href="#bench"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Optical Bench
              </a>
              <a
                href="#stability"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Stability Map
              </a>
              <a
                href="#telemetry"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Telemetry
              </a>
              <a
                href="#examiner"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                AI Examiner
              </a>
              <a
                href="#roadmap"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Roadmap
              </a>
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handleExportLabReport}
                className="px-4 py-2 text-xs font-semibold rounded-lg text-slate-950 transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                style={{
                  backgroundColor: 'var(--laser-color)',
                  boxShadow: '0 0 18px -4px rgba(var(--laser-rgb), 0.6)',
                }}
              >
                Export Lab Report
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Lab Title & One-Click Preset Bar */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-800/70 mb-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white text-balance">
                Laser Resonator &amp; Gaussian Beam Diagnostic Lab
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1.5 text-xs font-mono text-slate-400">
                <span className={`font-semibold ${statusTone}`}>
                  {statusGlyph} {physics.status}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-200">{physics.geometry}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {physics.wavelength.label} ({physics.wavelength.medium})
                </span>
              </div>
            </div>

            {/* Four One-Click Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2"
                role="group"
                aria-label="Resonator presets"
              >
                {CAVITY_PRESETS.map((preset) => {
                  const active = isPresetMatch(config, preset.config);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setConfig({ ...preset.config })}
                      title={preset.subtitle}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200 ${
                        active
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800/70 hover:text-white'
                      }`}
                      style={
                        active
                          ? {
                              boxShadow: `inset 0 0 0 1px ${physics.wavelength.color}, 0 0 14px -4px rgba(${physics.wavelength.rgb}, 0.45)`,
                            }
                          : {
                              boxShadow: 'inset 0 0 0 1px rgba(148, 163, 184, 0.16)',
                            }
                      }
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
              <SectionInfoButton
                title="One-Click Lab Presets"
                summary="Instantly loads canonical laser resonator benchmarks used in optics laboratories so you can compare stable, confocal, hemispherical, and unstable cavity behaviors."
                points={[
                  'He-Ne Symmetric (632.8 nm): Classic stable cavity with waist centered at L/2.',
                  'Confocal Nd:YAG (1064 nm): Sits at g₁=g₂=0 where mirror spacing equals curvature (L=R).',
                  'Hemispherical Green (532 nm): Plano-concave resonator pinning the tight waist right on flat M1.',
                  'Unstable Breach Demo (632.8 nm): Exceeds L > 2R (S > 1) so rays diverge and escape.',
                ]}
              />
            </div>
          </div>

          {/* 2-Column Responsive Diagnostic Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Live Optical Bench Canvas + Parameter Controls */}
            <div className="xl:col-span-7 space-y-6">
              <section id="bench" className="lab-panel rounded-xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-semibold tracking-tight text-slate-100">
                      Live Optical Bench Simulation
                    </h2>
                    <SectionInfoButton
                      title="Live Optical Bench Simulation"
                      summary="Real-time 60 FPS cross-section of the laser cavity between mirrors M1 and M2 showing how mirror curvature traps or ejects light."
                      points={[
                        'Mirror curves dynamically bend with R₁ and R₂ (or turn straight when Flat ∞ is selected).',
                        'When confined, displays the glowing TEM₀₀ Gaussian beam envelope ±w(z), standing-wave interference shimmer, phase fronts, and dashed waist marker z₀.',
                        'When unstable, switches to crimson and traces paraxial ABCD rays bouncing and escaping past the mirror apertures.',
                        'Hover anywhere along the optical axis to probe exact beam radius w(z) in millimeters.',
                      ]}
                      formula="w(z) = w₀ · √(1 + ((z − z₀) / z_R)²)"
                    />
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    Hover along axis to probe w(z)
                  </span>
                </div>

                <OpticalBenchCanvas physics={physics} canvasRef={benchCanvasRef} />
              </section>

              <ControlsPanel config={config} onChange={setConfig} />
            </div>

            {/* RIGHT COLUMN: g1-g2 Stability Diagram + Telemetry + Gemini AI Examiner */}
            <div className="xl:col-span-5 space-y-6">
              <section id="stability" className="lab-panel rounded-xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-semibold tracking-tight text-slate-100">
                      g₁–g₂ Stability Diagram
                    </h2>
                    <SectionInfoButton
                      title="g₁–g₂ Stability Diagram"
                      summary="Plots the resonator's dimensionless mirror parameters g₁ = 1 − L/R₁ and g₂ = 1 − L/R₂ against the classic Fox-Li / Kogelnik hyperbolic stability map."
                      points={[
                        'Emerald shaded zones in Quadrants I & III satisfy 0 ≤ g₁g₂ ≤ 1 where Gaussian modes remain self-reproducing.',
                        'The live crosshair turns emerald when stable, amber on marginal boundaries (Confocal, Planar, Concentric), and crimson red when unstable.',
                        'Distance from the green boundary curve visually indicates your mechanical alignment tolerance.',
                      ]}
                      formula="Stability Condition: 0 < g₁ · g₂ < 1"
                    />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    ({physics.g1.toFixed(2)}, {physics.g2.toFixed(2)}) · S = {physics.S.toFixed(3)}
                  </span>
                </div>

                <StabilityChartCanvas
                  physics={physics}
                  canvasRef={stabilityCanvasRef}
                />
              </section>

              <TelemetryPanel physics={physics} />

              <ExaminerPanel
                physics={physics}
                diagnosis={diagnosis}
                vivaQuestions={vivaQuestions}
                onDiagnosisChange={setDiagnosis}
                onVivaChange={setVivaQuestions}
                onExportReport={handleExportLabReport}
              />
            </div>
          </div>

          {/* Upcoming Features & Future Research Scope */}
          <UpcomingFeaturesPanel />
        </main>
      </div>

      {/* Print / PDF Lab Report Document */}
      <PrintLabReport
        physics={physics}
        diagnosis={diagnosis}
        vivaQuestions={vivaQuestions}
        benchSnapshot={benchSnapshot}
        stabilitySnapshot={stabilitySnapshot}
      />
    </>
  );
}
