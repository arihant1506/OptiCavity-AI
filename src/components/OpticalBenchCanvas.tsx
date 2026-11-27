import React, { useEffect, useRef, useState } from 'react';
import {
  type CavityPhysics,
  computeEscapingRayPath,
} from '../physics/resonator';

interface OpticalBenchCanvasProps {
  physics: CavityPhysics;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

interface ProbeInfo {
  zCm: number;
  wMm: number | null;
  canvasX: number;
}

export const OpticalBenchCanvas: React.FC<OpticalBenchCanvasProps> = ({
  physics,
  canvasRef: externalRef,
}) => {
  const internalRef = useRef<HTMLCanvasElement | null>(null);
  const canvasElRef = externalRef ?? internalRef;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const physicsRef = useRef<CavityPhysics>(physics);
  const probeRef = useRef<ProbeInfo | null>(null);
  const [hoverProbe, setHoverProbe] = useState<ProbeInfo | null>(null);

  useEffect(() => {
    physicsRef.current = physics;
  }, [physics]);

  useEffect(() => {
    const canvas = canvasElRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrameId = 0;
    let width = container.clientWidth;
    let height = container.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!container || !canvas) return;
      width = Math.max(320, container.clientWidth);
      height = Math.max(300, container.clientHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startTime = performance.now();

    const drawMirror = (
      cx: number,
      centerY: number,
      halfH: number,
      radiusCm: number | null,
      side: 'left' | 'right',
      accentColor: string,
      accentRgb: string,
      isUnstable: boolean,
      railY: number
    ) => {
      // Visual concave sagitta proportional to curvature 1/R
      const sagitta =
        radiusCm === null
          ? 0
          : Math.min(26, Math.max(3.5, 420 / radiusCm));

      const substrateThick = 16;
      const dir = side === 'left' ? 1 : -1; // +1 means reflective surface faces right (M1), -1 faces left (M2)
      const backX = cx - dir * substrateThick;

      // Kinematic optical post & rail clamp
      const postW = 10;
      const postTop = centerY + halfH + 4;
      const postCenterX = backX + dir * (substrateThick * 0.45);

      ctx.save();
      // Post vertical rod
      const postGrad = ctx.createLinearGradient(postCenterX - postW / 2, 0, postCenterX + postW / 2, 0);
      postGrad.addColorStop(0, '#1e293b');
      postGrad.addColorStop(0.45, '#475569');
      postGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = postGrad;
      ctx.fillRect(postCenterX - postW / 2, postTop, postW, Math.max(6, railY - postTop));

      // Mirror mount collar & rail carrier block
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.fillRect(postCenterX - 16, railY - 12, 32, 14);
      ctx.strokeRect(postCenterX - 16, railY - 12, 32, 14);

      // Thumbscrew micrometer detail on back of mirror mount
      ctx.fillStyle = '#334155';
      ctx.fillRect(backX - dir * 7, centerY - 26, dir * 7, 10);
      ctx.fillRect(backX - dir * 7, centerY + 16, dir * 7, 10);

      // Fused silica mirror substrate shape
      // Inner reflective curve goes from (cx + dir * sagitta, centerY - halfH) through (cx, centerY) to (cx + dir * sagitta, centerY + halfH)
      // Wait: for concave mirror facing inward, the edges curve INWARD toward the cavity center, and vertex is at cx!
      const edgeX = cx + dir * sagitta;
      const ctrlX = cx - dir * sagitta; // Quadratic Bezier control point so midpoint at t=0.5 sits at x = cx!

      ctx.beginPath();
      ctx.moveTo(backX, centerY - halfH);
      ctx.lineTo(edgeX, centerY - halfH);
      ctx.quadraticCurveTo(ctrlX, centerY, edgeX, centerY + halfH);
      ctx.lineTo(backX, centerY + halfH);
      ctx.closePath();

      const glassGrad = ctx.createLinearGradient(backX, centerY - halfH, edgeX, centerY + halfH);
      glassGrad.addColorStop(0, 'rgba(30, 41, 59, 0.92)');
      glassGrad.addColorStop(0.55, 'rgba(51, 65, 85, 0.78)');
      glassGrad.addColorStop(1, 'rgba(148, 163, 184, 0.32)');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // High-Reflectivity (HR) dielectric coating curve along inner face
      ctx.beginPath();
      ctx.moveTo(edgeX, centerY - halfH);
      ctx.quadraticCurveTo(ctrlX, centerY, edgeX, centerY + halfH);
      ctx.strokeStyle = isUnstable ? '#f87171' : '#e2e8f0';
      ctx.lineWidth = 2.6;
      ctx.shadowColor = isUnstable ? 'rgba(239, 68, 68, 0.75)' : `rgba(${accentRgb}, 0.75)`;
      ctx.shadowBlur = 10;
      ctx.stroke();

      // Secondary subtle dielectric accent sheen
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isUnstable ? 'rgba(239, 68, 68, 0.7)' : accentColor;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Mirror header label above mount
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0';
      const labelX = side === 'left' ? cx - 2 : cx + 2;
      const mName = side === 'left' ? 'M1' : 'M2';
      const rText = radiusCm === null ? 'Flat (∞)' : `R=${radiusCm}cm`;
      ctx.fillText(mName, labelX, centerY - halfH - 22);
      ctx.font = '400 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(rText, labelX, centerY - halfH - 9);

      ctx.restore();
    };

    const render = (now: number) => {
      const p = physicsRef.current;
      const t = reducedMotion ? 0 : (now - startTime) * 0.001;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Deep dark optical breadboard backdrop
      ctx.fillStyle = '#050811';
      ctx.fillRect(0, 0, width, height);

      // Subtle M6 threaded breadboard hole grid
      const gridStep = 26;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.085)';
      for (let gx = 18; gx < width - 10; gx += gridStep) {
        for (let gy = 48; gy < height - 48; gy += gridStep) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Geometry coordinates
      const padLeft = Math.max(66, width * 0.11);
      const padRight = Math.max(66, width * 0.11);
      const m1X = padLeft;
      const m2X = width - padRight;
      const cavitySpanPx = Math.max(120, m2X - m1X);
      const centerY = height * 0.49;
      const halfMirrorH = Math.min(92, Math.max(64, height * 0.255));
      const railY = height - 42;

      const zToX = (zCm: number) => m1X + (zCm / p.L_cm) * cavitySpanPx;

      // 2. Optical Rail with calibrated cm scale ticks
      const railGrad = ctx.createLinearGradient(0, railY, 0, railY + 14);
      railGrad.addColorStop(0, '#1e293b');
      railGrad.addColorStop(0.5, '#0f172a');
      railGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = railGrad;
      ctx.fillRect(m1X - 36, railY, cavitySpanPx + 72, 12);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(m1X - 36, railY, cavitySpanPx + 72, 12);

      // Adaptive scale ticks for L_cm
      const majorStepCm =
        p.L_cm <= 25 ? 5 : p.L_cm <= 60 ? 10 : p.L_cm <= 110 ? 20 : 25;
      const minorStepCm = majorStepCm / 2;

      ctx.font = '400 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      for (let cm = 0; cm <= p.L_cm + 0.001; cm += minorStepCm) {
        const clampedCm = Math.min(cm, p.L_cm);
        const tx = zToX(clampedCm);
        const isMajor = Math.abs(clampedCm % majorStepCm) < 0.01 || clampedCm === p.L_cm;
        ctx.beginPath();
        ctx.moveTo(tx, railY + 12);
        ctx.lineTo(tx, railY + (isMajor ? 20 : 16));
        ctx.strokeStyle = isMajor ? 'rgba(148, 163, 184, 0.65)' : 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (isMajor) {
          // Prevent label overlap if final L is very close to previous major tick
          if (clampedCm < p.L_cm && p.L_cm - clampedCm < majorStepCm * 0.45) {
            continue;
          }
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(`${Math.round(clampedCm)}`, tx, railY + 32);
        }
      }
      ctx.textAlign = 'right';
      ctx.fillStyle = '#64748b';
      ctx.fillText('z (cm)', m2X + 36, railY + 32);

      // 3. Optical Axis centerline
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(m1X - 18, centerY);
      ctx.lineTo(m2X + 18, centerY);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      const laserColor = p.wavelength.color;
      const laserRgb = p.wavelength.rgb;

      // 4. Beam Rendering: Gaussian TEM00 Mode vs Unstable Diverging Rays
      if (p.modeConfined && p.w0_mm !== null && p.w1_mm !== null && p.w2_mm !== null && p.z0_cm !== null && p.zR_cm !== null) {
        const maxWmm = Math.max(p.w0_mm, p.w1_mm, p.w2_mm);
        // Smooth adaptive vertical scaling so beam fits comfortably within mirror aperture
        const fullScaleMm = Math.max(maxWmm * 1.48, 0.25);
        const mmToPx = (halfMirrorH * 0.86) / fullScaleMm;

        const samples = 200;
        const ptsX: number[] = new Array(samples + 1);
        const ptsW: number[] = new Array(samples + 1);

        for (let i = 0; i <= samples; i++) {
          const z = (i / samples) * p.L_cm;
          const wMm = p.beamRadiusAt(z) ?? p.w0_mm;
          ptsX[i] = zToX(z);
          ptsW[i] = Math.min(halfMirrorH * 0.92, Math.max(4, wMm * mmToPx));
        }

        // Layer A: Wide atmospheric laser halo
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const yTop = centerY - ptsW[i] * 1.55;
          if (i === 0) ctx.moveTo(ptsX[i], yTop);
          else ctx.lineTo(ptsX[i], yTop);
        }
        for (let i = samples; i >= 0; i--) {
          ctx.lineTo(ptsX[i], centerY + ptsW[i] * 1.55);
        }
        ctx.closePath();

        const haloGrad = ctx.createLinearGradient(0, centerY - halfMirrorH, 0, centerY + halfMirrorH);
        haloGrad.addColorStop(0, `rgba(${laserRgb}, 0)`);
        haloGrad.addColorStop(0.5, `rgba(${laserRgb}, 0.14)`);
        haloGrad.addColorStop(1, `rgba(${laserRgb}, 0)`);
        ctx.fillStyle = haloGrad;
        ctx.fill();
        ctx.restore();

        // Layer B: Core Gaussian TEM00 shaded envelope
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const yTop = centerY - ptsW[i];
          if (i === 0) ctx.moveTo(ptsX[i], yTop);
          else ctx.lineTo(ptsX[i], yTop);
        }
        for (let i = samples; i >= 0; i--) {
          ctx.lineTo(ptsX[i], centerY + ptsW[i]);
        }
        ctx.closePath();

        // Clip interior for standing-wave shimmer and phase fronts
        ctx.clip();

        const coreGrad = ctx.createLinearGradient(0, centerY - maxWmm * mmToPx, 0, centerY + maxWmm * mmToPx);
        coreGrad.addColorStop(0, `rgba(${laserRgb}, 0.18)`);
        coreGrad.addColorStop(0.28, `rgba(${laserRgb}, 0.42)`);
        coreGrad.addColorStop(0.5, `rgba(255, 255, 255, 0.62)`);
        coreGrad.addColorStop(0.72, `rgba(${laserRgb}, 0.42)`);
        coreGrad.addColorStop(1, `rgba(${laserRgb}, 0.18)`);
        ctx.fillStyle = coreGrad;
        ctx.fill();

        // Standing-wave longitudinal interference shimmer along optical axis
        const numNodes = 44;
        for (let n = 0; n < numNodes; n++) {
          const frac = (n + 0.5) / numNodes;
          const sx = m1X + frac * cavitySpanPx;
          const idx = Math.min(samples, Math.round(frac * samples));
          const localW = ptsW[idx];
          const phase = Math.sin(n * 1.15 - t * 6.5) * Math.cos(n * 0.55 + t * 4.2);
          const intensity = 0.08 + 0.18 * Math.abs(phase);

          const nodeGrad = ctx.createRadialGradient(sx, centerY, 0.5, sx, centerY, localW * 0.85);
          nodeGrad.addColorStop(0, `rgba(255, 255, 255, ${intensity * 0.95})`);
          nodeGrad.addColorStop(0.45, `rgba(${laserRgb}, ${intensity * 0.8})`);
          nodeGrad.addColorStop(1, `rgba(${laserRgb}, 0)`);
          ctx.fillStyle = nodeGrad;
          ctx.fillRect(sx - 8, centerY - localW, 16, localW * 2);
        }

        // Animated bidirectional traveling wave pulses inside the cavity
        for (let k = 0; k < 2; k++) {
          const dirFrac = k === 0 ? (t * 0.42) % 1 : 1 - ((t * 0.42 + 0.5) % 1);
          const px = m1X + dirFrac * cavitySpanPx;
          const pGrad = ctx.createRadialGradient(px, centerY, 2, px, centerY, 54);
          pGrad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
          pGrad.addColorStop(0.4, `rgba(${laserRgb}, 0.16)`);
          pGrad.addColorStop(1, `rgba(${laserRgb}, 0)`);
          ctx.fillStyle = pGrad;
          ctx.fillRect(px - 60, centerY - halfMirrorH, 120, halfMirrorH * 2);
        }

        // Subtle curved wavefront phase lines
        const numFronts = 11;
        ctx.strokeStyle = `rgba(255, 255, 255, 0.16)`;
        ctx.lineWidth = 1;
        for (let f = 1; f < numFronts; f++) {
          const z = (f / numFronts) * p.L_cm;
          const fx = zToX(z);
          const idx = Math.round((f / numFronts) * samples);
          const wPx = ptsW[idx] * 0.92;
          const dz = z - p.z0_cm;
          // Curvature proportional to dz / (dz^2 + zR^2)
          const invR = dz / (dz * dz + p.zR_cm * p.zR_cm);
          const curveBulge = Math.max(-14, Math.min(14, invR * 220));

          ctx.beginPath();
          ctx.moveTo(fx - curveBulge * 0.5, centerY - wPx);
          ctx.quadraticCurveTo(fx + curveBulge * 0.5, centerY, fx - curveBulge * 0.5, centerY + wPx);
          ctx.stroke();
        }
        ctx.restore();

        // Layer C: Glowing upper & lower 1/e² beam envelope boundary curves
        ctx.save();
        ctx.strokeStyle = laserColor;
        ctx.lineWidth = 2;
        ctx.shadowColor = `rgba(${laserRgb}, 0.9)`;
        ctx.shadowBlur = 10;

        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          if (i === 0) ctx.moveTo(ptsX[i], centerY - ptsW[i]);
          else ctx.lineTo(ptsX[i], centerY - ptsW[i]);
        }
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          if (i === 0) ctx.moveTo(ptsX[i], centerY + ptsW[i]);
          else ctx.lineTo(ptsX[i], centerY + ptsW[i]);
        }
        ctx.stroke();
        ctx.restore();

        // Layer D: Beam Waist z0 dashed vertical marker & w0 / w1 / w2 telemetry callouts
        const clampedZ0 = Math.max(0, Math.min(p.L_cm, p.z0_cm));
        const z0X = zToX(clampedZ0);
        const w0Px = Math.min(halfMirrorH * 0.92, Math.max(4, p.w0_mm * mmToPx));

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(z0X, centerY - halfMirrorH - 6);
        ctx.lineTo(z0X, railY - 4);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();

        // Waist dimension tick arrows at z0
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(z0X, centerY - w0Px, 3, 0, Math.PI * 2);
        ctx.arc(z0X, centerY + w0Px, 3, 0, Math.PI * 2);
        ctx.fill();

        // Waist callout box positioned cleanly above waist (avoid colliding with M1/M2 labels)
        const waistLabelX = Math.max(m1X + 68, Math.min(m2X - 68, z0X));
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`w₀ = ${p.w0_mm.toFixed(3)} mm`, waistLabelX, centerY - halfMirrorH - 17);
        ctx.font = '400 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`z₀ = ${p.z0_cm.toFixed(1)} cm`, waistLabelX, centerY - halfMirrorH - 4);

        // Mirror spot size labels w1 and w2
        ctx.font = '500 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#cbd5e1';
        ctx.textAlign = 'left';
        ctx.fillText(`w₁=${p.w1_mm.toFixed(3)}mm`, m1X + 10, centerY + halfMirrorH + 15);
        ctx.textAlign = 'right';
        ctx.fillText(`w₂=${p.w2_mm.toFixed(3)}mm`, m2X - 10, centerY + halfMirrorH + 15);
        ctx.restore();
      } else {
        // UNSTABLE or UNCONFINED MARGINAL BOUNDARY: Animate diverging paraxial rays escaping cavity
        const isUnstable = p.status === 'UNSTABLE';
        const rayColor = isUnstable ? '#ef4444' : '#f59e0b';
        const rayRgb = isUnstable ? '239, 68, 68' : '245, 158, 11';

        const seeds = [
          { y0: 0.08, s0: 0.14 },
          { y0: -0.08, s0: -0.14 },
          { y0: 0.18, s0: -0.09 },
          { y0: -0.18, s0: 0.09 },
        ];

        ctx.save();
        seeds.forEach((seed, idx) => {
          const segments = computeEscapingRayPath(
            p.L_cm,
            p.R1_cm,
            p.R2_cm,
            seed.y0,
            seed.s0,
            6
          );

          // Draw faint trajectory trace
          ctx.beginPath();
          segments.forEach((seg, sIdx) => {
            const x1 = m1X + seg.zStart * cavitySpanPx;
            const y1 = centerY + seg.yStart * halfMirrorH;
            const x2 = m1X + seg.zEnd * cavitySpanPx;
            const y2 = centerY + seg.yEnd * halfMirrorH;
            if (sIdx === 0) ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
          });
          ctx.strokeStyle = `rgba(${rayRgb}, 0.45)`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Draw animated photon pulse racing along the escaping trajectory
          const totalSegs = segments.length;
          if (totalSegs > 0) {
            const cycleProgress = ((t * 0.95 + idx * 0.25) % 1) * totalSegs;
            const activeIdx = Math.min(totalSegs - 1, Math.floor(cycleProgress));
            const localFrac = cycleProgress - activeIdx;
            const seg = segments[activeIdx];
            const px = m1X + (seg.zStart + (seg.zEnd - seg.zStart) * localFrac) * cavitySpanPx;
            const py = centerY + (seg.yStart + (seg.yEnd - seg.yStart) * localFrac) * halfMirrorH;

            // Bright trailing streak on current segment
            const sx = m1X + seg.zStart * cavitySpanPx;
            const sy = centerY + seg.yStart * halfMirrorH;
            const streakGrad = ctx.createLinearGradient(sx, sy, px, py);
            streakGrad.addColorStop(0, `rgba(${rayRgb}, 0.05)`);
            streakGrad.addColorStop(1, rayColor);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(px, py);
            ctx.strokeStyle = streakGrad;
            ctx.lineWidth = 2.4;
            ctx.shadowColor = `rgba(${rayRgb}, 0.9)`;
            ctx.shadowBlur = 10;
            ctx.stroke();

            // Glowing photon head
            ctx.beginPath();
            ctx.arc(px, py, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.shadowBlur = 0;

            // Escape arrow marker at end of escaped segment
            const lastSeg = segments[segments.length - 1];
            if (lastSeg.escaped) {
              const ex = m1X + lastSeg.zEnd * cavitySpanPx;
              const ey = centerY + lastSeg.yEnd * halfMirrorH;
              ctx.beginPath();
              ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${rayRgb}, 0.75)`;
              ctx.fill();
            }
          }
        });

        // Subtle diagnostic annotation below center
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isUnstable ? '#fca5a5' : '#fcd34d';
        const msg = isUnstable
          ? `Stability Violated (S = ${p.S.toFixed(3)}) — Diverging Rays Escape Cavity`
          : `Marginal Boundary (${p.geometry}) — TEM₀₀ Mode Unconfined`;
        ctx.fillText(msg, (m1X + m2X) / 2, centerY + halfMirrorH + 17);
        ctx.restore();
      }

      // 5. Draw Mirrors M1 and M2 over beam edges so contact is crisp
      drawMirror(
        m1X,
        centerY,
        halfMirrorH,
        p.R1_cm,
        'left',
        laserColor,
        laserRgb,
        p.status === 'UNSTABLE',
        railY
      );
      drawMirror(
        m2X,
        centerY,
        halfMirrorH,
        p.R2_cm,
        'right',
        laserColor,
        laserRgb,
        p.status === 'UNSTABLE',
        railY
      );

      // 6. Interactive Crosshair Probe Overlay
      const probe = probeRef.current;
      if (probe && probe.canvasX >= m1X && probe.canvasX <= m2X) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(probe.canvasX, 42);
        ctx.lineTo(probe.canvasX, railY);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // 7. Top HUD Status Strip (non-hue-only text + glyph)
      ctx.save();
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      if (p.status === 'STABLE') {
        ctx.fillStyle = '#34d399';
        ctx.fillText(`● STABLE  ·  TEM₀₀ CONFINED  ·  ${p.wavelength.label} ${p.wavelength.medium}`, 16, 24);
      } else if (p.status === 'MARGINALLY STABLE') {
        ctx.fillStyle = '#fbbf24';
        const sub = p.modeConfined ? 'CONFOCAL TEM₀₀ LIMIT' : 'MODE UNCONFINED';
        ctx.fillText(`▲ MARGINALLY STABLE  ·  ${sub}  ·  ${p.wavelength.label}`, 16, 24);
      } else {
        ctx.fillStyle = '#f87171';
        ctx.fillText(`✖ UNSTABLE  ·  RAY ESCAPE  ·  S = ${p.S.toFixed(3)}`, 16, 24);
      }

      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#94a3b8';
      if (probe) {
        const wStr = probe.wMm !== null ? `w(z) = ${probe.wMm.toFixed(3)} mm` : 'Mode Unconfined';
        ctx.fillText(`Probe: z = ${probe.zCm.toFixed(1)} cm · ${wStr}`, width - 16, 24);
      } else {
        ctx.fillText(`L = ${p.L_cm} cm · FSR = ${p.fsr_MHz.toFixed(1)} MHz`, width - 16, 24);
      }
      ctx.restore();

      ctx.restore();
      animFrameId = requestAnimationFrame(render);
    };

    animFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animFrameId);
      observer.disconnect();
    };
  }, [canvasElRef]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasElRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const padLeft = Math.max(66, rect.width * 0.11);
    const padRight = Math.max(66, rect.width * 0.11);
    const span = Math.max(120, rect.width - padLeft - padRight);
    if (x < padLeft || x > rect.width - padRight) {
      probeRef.current = null;
      setHoverProbe(null);
      return;
    }
    const zCm = ((x - padLeft) / span) * physics.L_cm;
    const wMm = physics.beamRadiusAt(zCm);
    const info = { zCm, wMm, canvasX: x };
    probeRef.current = info;
    setHoverProbe(info);
  };

  const handleMouseLeave = () => {
    probeRef.current = null;
    setHoverProbe(null);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[350px] sm:h-[400px] rounded-xl overflow-hidden border border-slate-800/90 bg-[#050811]"
    >
      <canvas
        ref={canvasElRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        aria-label="Live optical bench laser cavity simulation canvas"
        className="block w-full h-full cursor-crosshair"
      />
      {hoverProbe && (
        <span className="sr-only">
          Probe at {hoverProbe.zCm.toFixed(1)} cm
        </span>
      )}
    </div>
  );
};
