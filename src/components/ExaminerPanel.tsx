import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileDown, GraduationCap, Loader2, Stethoscope } from 'lucide-react';
import type { CavityPhysics } from '../physics/resonator';
import { SectionInfoButton } from './SectionInfoButton';

export interface DiagnosticReport {
  classificationSummary: string;
  alignmentSensitivity: string;
  optimizationRecommendation: string;
  riskLevel: string;
}

export interface VivaQuestion {
  topic: string;
  question: string;
  answer: string;
  equationHint: string;
}

interface ExaminerPanelProps {
  physics: CavityPhysics;
  diagnosis: DiagnosticReport | null;
  vivaQuestions: VivaQuestion[] | null;
  onDiagnosisChange: (report: DiagnosticReport | null) => void;
  onVivaChange: (questions: VivaQuestion[] | null) => void;
  onExportReport: () => void;
}

export const ExaminerPanel: React.FC<ExaminerPanelProps> = ({
  physics,
  diagnosis,
  vivaQuestions,
  onDiagnosisChange,
  onVivaChange,
  onExportReport,
}) => {
  const [loadingMode, setLoadingMode] = useState<'diagnose' | 'viva' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedViva, setExpandedViva] = useState<Record<number, boolean>>({});
  const [activeTab, setActiveTab] = useState<'diagnosis' | 'viva'>('diagnosis');

  const buildPayload = () => ({
    L_cm: physics.L_cm,
    R1_cm: physics.R1_cm,
    R2_cm: physics.R2_cm,
    wavelengthNm: physics.wavelength.nm,
    wavelengthMedium: physics.wavelength.medium,
    g1: physics.g1,
    g2: physics.g2,
    S: physics.S,
    status: physics.status,
    geometry: physics.geometry,
    modeConfined: physics.modeConfined,
    w0_mm: physics.w0_mm,
    w1_mm: physics.w1_mm,
    w2_mm: physics.w2_mm,
    z0_cm: physics.z0_cm,
    zR_cm: physics.zR_cm,
    divergence_mrad: physics.divergence_mrad,
    fsr_MHz: physics.fsr_MHz,
  });

  const handleDiagnose = async () => {
    setLoadingMode('diagnose');
    setErrorMsg(null);
    setActiveTab('diagnosis');
    try {
      const res = await fetch('/api/examiner/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Diagnostic request failed (${res.status})`);
      }
      onDiagnosisChange(data as DiagnosticReport);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI Optics Examiner.');
    } finally {
      setLoadingMode(null);
    }
  };

  const handleViva = async () => {
    setLoadingMode('viva');
    setErrorMsg(null);
    setActiveTab('viva');
    setExpandedViva({});
    try {
      const res = await fetch('/api/examiner/viva', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Viva generation failed (${res.status})`);
      }
      onVivaChange((data.questions as VivaQuestion[]) ?? []);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate viva questions.');
    } finally {
      setLoadingMode(null);
    }
  };

  const toggleVivaItem = (index: number) => {
    setExpandedViva((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <section id="examiner" className="lab-panel rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold tracking-tight text-slate-100">
            AI Optics Examiner
          </h2>
          <SectionInfoButton
            title="AI Optics Examiner"
            summary="Sends your active cavity state (L, R₁, R₂, λ, g₁, g₂, S, w₀, z_R) to Gemini to deliver engineering diagnostics, oral exam prep, and printable lab documentation."
            points={[
              'Diagnose & Optimize: Produces a 3-point physics summary, real-world tilt sensitivity, and exact millimeter adjustments.',
              'Generate Viva Q&A: Creates 3 tailored graduate-level laser physics oral exam questions with expandable model answers.',
              'Export Lab Report: Generates a clean print/PDF lab sheet including formulas, live canvas captures, and AI analysis.',
            ]}
          />
        </div>
        <span className="text-xs font-mono text-slate-400">
          Live state telemetry analysis
        </span>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 py-4 border-b border-slate-800/70">
        <button
          type="button"
          onClick={handleDiagnose}
          disabled={loadingMode !== null}
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-slate-950 transition-all duration-150 whitespace-nowrap disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          style={{
            backgroundColor: 'var(--laser-color)',
            boxShadow: '0 0 18px -4px rgba(var(--laser-rgb), 0.65)',
          }}
        >
          {loadingMode === 'diagnose' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          ) : (
            <Stethoscope className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>Diagnose &amp; Optimize</span>
        </button>

        <button
          type="button"
          onClick={handleViva}
          disabled={loadingMode !== null}
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium text-slate-100 bg-slate-800/90 border border-slate-700/80 hover:bg-slate-800 hover:border-slate-500 transition-colors duration-150 whitespace-nowrap disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200"
        >
          {loadingMode === 'viva' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          ) : (
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>Generate Viva Q&amp;A</span>
        </button>

        <button
          type="button"
          onClick={onExportReport}
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium text-slate-200 bg-slate-900/80 border border-slate-700/70 hover:bg-slate-800/70 hover:border-slate-500 transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200"
        >
          <FileDown className="w-3.5 h-3.5 shrink-0" />
          <span>Export Lab Report</span>
        </button>
      </div>

      {/* View Switcher if both have content */}
      {(diagnosis || vivaQuestions) && (
        <div className="flex items-center gap-5 pt-3.5 pb-1 text-xs">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('diagnosis')}
              className={`pb-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'diagnosis'
                  ? 'text-white border-slate-200'
                  : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              Engineering Report
            </button>
            <div className="pb-2">
              <SectionInfoButton
                title="Engineering Report Tab"
                summary="Summarizes the resonator geometry class, real-world mechanical & thermal alignment sensitivity, and recommends an exact millimeter adjustment to improve stability or spot size."
              />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('viva')}
              className={`pb-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'viva'
                  ? 'text-white border-slate-200'
                  : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              Professor Viva Q&amp;A {vivaQuestions ? `(${vivaQuestions.length})` : ''}
            </button>
            <div className="pb-2">
              <SectionInfoButton
                title="Professor Viva Q&A Tab"
                summary="Generates 3 challenging oral-examination questions tailored specifically to your current L, R₁, R₂, and λ configuration. Click any question to reveal the concise model answer and formula."
              />
            </div>
          </div>
        </div>
      )}

      {/* Error State */}
      {errorMsg && (
        <div
          role="alert"
          className="mt-4 p-3.5 rounded-lg bg-rose-950/40 border border-rose-500/35 text-xs text-rose-200 leading-relaxed"
        >
          {errorMsg}
        </div>
      )}

      {/* Loading State */}
      {loadingMode !== null && (
        <div className="py-8 flex flex-col items-center justify-center gap-2.5 text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-slate-200" />
          <p className="text-xs font-mono">
            {loadingMode === 'diagnose'
              ? 'Evaluating ABCD matrix & alignment sensitivity...'
              : 'Drafting graduate laser physics viva questions...'}
          </p>
        </div>
      )}

      {/* Empty Initial State */}
      {loadingMode === null && !diagnosis && !vivaQuestions && !errorMsg && (
        <div className="py-6 text-sm text-slate-400 leading-relaxed">
          Select <strong className="text-slate-200 font-medium">Diagnose &amp; Optimize</strong> to receive a 3-point engineering assessment with exact millimeter alignment adjustments, or generate tailored laser-physics viva examination questions for the current cavity.
        </div>
      )}

      {/* 3-Point Engineering Report */}
      {loadingMode === null && activeTab === 'diagnosis' && diagnosis && (
        <div className="pt-4 space-y-5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>3-Point Resonator Assessment</span>
            <span>
              Sensitivity Risk:{' '}
              <strong className="text-slate-100">{diagnosis.riskLevel}</strong>
            </span>
          </div>

          <div className="space-y-4">
            <div className="pb-4 border-b border-slate-800/70">
              <h3 className="text-xs font-semibold text-slate-200 mb-1.5">
                01. Cavity Classification &amp; Physics Summary
              </h3>
              <p className="text-[13.5px] text-slate-300 leading-relaxed">
                {diagnosis.classificationSummary}
              </p>
            </div>

            <div className="pb-4 border-b border-slate-800/70">
              <h3 className="text-xs font-semibold text-slate-200 mb-1.5">
                02. Real-World Alignment Sensitivity
              </h3>
              <p className="text-[13.5px] text-slate-300 leading-relaxed">
                {diagnosis.alignmentSensitivity}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-200 mb-1.5">
                03. Millimeter Optimization Adjustment
              </h3>
              <p className="text-[13.5px] text-slate-300 leading-relaxed">
                {diagnosis.optimizationRecommendation}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Viva Q&A List */}
      {loadingMode === null && activeTab === 'viva' && vivaQuestions && (
        <div className="pt-4 divide-y divide-slate-800/70">
          {vivaQuestions.map((item, idx) => {
            const open = Boolean(expandedViva[idx]);
            return (
              <div key={idx} className="py-3.5 first:pt-1 last:pb-0">
                <button
                  type="button"
                  onClick={() => toggleVivaItem(idx)}
                  aria-expanded={open}
                  className="w-full flex items-start justify-between gap-3 text-left group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200 rounded-md"
                >
                  <div>
                    <div className="text-[11px] font-mono text-slate-400 mb-1">
                      Question {idx + 1} · {item.topic}
                    </div>
                    <p className="text-[13.5px] font-medium text-slate-100 group-hover:text-white leading-snug">
                      {item.question}
                    </p>
                  </div>
                  <span className="mt-1 text-slate-400 group-hover:text-slate-200 shrink-0">
                    {open ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {open && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800/50 space-y-2">
                    <p className="text-[13px] text-slate-300 leading-relaxed">
                      {item.answer}
                    </p>
                    {item.equationHint && (
                      <div className="text-xs font-mono text-slate-400">
                        Key relation: <span className="text-slate-200">{item.equationHint}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
