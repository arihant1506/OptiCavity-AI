import React from 'react';
import { SectionInfoButton } from './SectionInfoButton';

interface RoadmapItem {
  index: string;
  title: string;
  scope: string;
  description: string;
  physicsBasis: string;
}

const UPCOMING_FEATURES: RoadmapItem[] = [
  {
    index: '01.',
    title: 'Intracavity Thermal Lensing & Kerr Lens Solver',
    scope: 'Solid-State Lasers · Phase 2',
    description:
      'Insert a pump-heated Nd:YAG or Ti:Sapphire gain crystal inside the resonator with variable thermal focal length f_th to observe stability-zone drift under high pump power.',
    physicsBasis: '4-Element ABCD Matrix · M_rt = M_2 · M_d2 · M_lens(f_th) · M_d1 · M_1',
  },
  {
    index: '02.',
    title: 'Higher-Order Transverse Modes (TEMₘₙ & LGₚₗ)',
    scope: '2D Beam Profiler · Phase 2',
    description:
      'Interactive 2D cross-section intensity and phase visualizer for Hermite-Gaussian (TEM₀₁, TEM₁₁, TEM₂₂) and Laguerre-Gaussian optical vortex modes.',
    physicsBasis: 'Hₘ(√2x/w) · Hₙ(√2y/w) · exp(−(x²+y²)/w²)',
  },
  {
    index: '03.',
    title: 'Multi-Mirror Ring & Z-Fold Bow-Tie Cavities',
    scope: 'Astigmatic Optics · Phase 3',
    description:
      'Extend the linear two-mirror optical bench to 3- and 4-mirror folded and unidirectional ring cavities with tangential/sagittal astigmatism compensation.',
    physicsBasis: 'Off-axis mirror incidence θ · R_t = R·cos(θ), R_s = R/cos(θ)',
  },
  {
    index: '04.',
    title: 'Fox-Li Diffraction Loss & Mirror Tilt Tolerance',
    scope: 'Wave Optics · Phase 3',
    description:
      'Iterative Fresnel-Kirchhoff diffraction solver computing round-trip aperture clipping loss versus Fresnel number N_F and angular mirror misalignment Δα.',
    physicsBasis: 'Fresnel Number N_F = a² / (λ·L)',
  },
  {
    index: '05.',
    title: 'Longitudinal Mode Comb & Q-Switching Simulator',
    scope: 'Laser Spectroscopy · Phase 4',
    description:
      'Overlay Doppler/homogeneously broadened gain curves against discrete longitudinal cavity modes spaced by FSR = c/2L, plus transient Q-switched pulse envelopes.',
    physicsBasis: 'ν_q = q·(c / 2L) + (Δφ_Gouy / 2π)·(c / 2L)',
  },
  {
    index: '06.',
    title: 'CAD / Python ABCD & Experimental Data Export',
    scope: 'Lab Integration · Phase 4',
    description:
      'Export full beam waist profiles w(z), ABCD transfer matrices, and mirror specs as CSV, Python/SciPy notebooks, or camera beam-profiler comparison overlays.',
    physicsBasis: 'Direct M² beam-quality fit against real CCD knife-edge scans',
  },
];

export const UpcomingFeaturesPanel: React.FC = () => {
  return (
    <section id="roadmap" className="lab-panel rounded-xl p-5 sm:p-6 mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold tracking-tight text-slate-100">
            Upcoming Features &amp; Research Roadmap
          </h2>
          <SectionInfoButton
            title="Upcoming Features & Research Roadmap"
            summary="Planned engineering expansions that evolve OptiCavity AI from a two-mirror linear Gaussian resonator bench into a full wave-optics and multi-element laser design suite."
            points={[
              'Phase 2 adds intracavity thermal lensing and 2D TEMₘₙ transverse mode profilers.',
              'Phase 3 introduces folded/ring cavities and Fox-Li Fresnel diffraction loss solvers.',
              'Phase 4 connects simulation outputs with real lab CCD profiler data and Python/CSV exports.',
            ]}
          />
        </div>
        <span className="text-xs font-mono text-slate-400">
          Planned Future Scope · Phases 2–4
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-6 pt-5">
        {UPCOMING_FEATURES.map((feat) => (
          <div
            key={feat.index}
            className="flex flex-col justify-between pb-5 border-b border-slate-800/60 md:last:border-b-0 xl:nth-last-[-n+3]:border-b-0"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span className="text-xs font-mono text-slate-400">
                  {feat.scope}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100 leading-snug">
                <span className="font-mono text-slate-400 mr-1.5">{feat.index}</span>
                {feat.title}
              </h3>
              <p className="text-[13px] text-slate-400 leading-relaxed mt-2">
                {feat.description}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-800/50 text-[11px] font-mono text-slate-300/90">
              {feat.physicsBasis}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
