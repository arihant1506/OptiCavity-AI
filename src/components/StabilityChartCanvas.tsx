import React, { useEffect, useRef } from 'react';
import type { CavityPhysics } from '../physics/resonator';

interface StabilityChartCanvasProps {
  physics: CavityPhysics;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

const AXIS_MIN = -1.5;
const AXIS_MAX = 1.5;
const AXIS_RANGE = AXIS_MAX - AXIS_MIN;

export const StabilityChartCanvas: React.FC<StabilityChartCanvasProps> = ({
  physics,
  canvasRef: externalRef,
}) => {
  const internalRef = useRef<HTMLCanvasElement | null>(null);
  const canvasElRef = externalRef ?? internalRef;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const physicsRef = useRef<CavityPhysics>(physics);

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
      width = Math.max(240, container.clientWidth);
      height = Math.max(240, container.clientHeight);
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

    const render = (now: number) => {
      const p = physicsRef.current;
      const t = reducedMotion ? 0 : (now - startTime) * 0.001;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background
      ctx.fillStyle = '#050811';
      ctx.fillRect(0, 0, width, height);

      // Compute centered square plot box with margins for axis labels
      const padTop = 22;
      const padBottom = 34;
      const padLeft = 40;
      const padRight = 22;
      const plotSize = Math.max(140, Math.min(width - padLeft - padRight, height - padTop - padBottom));
      const plotLeft = Math.floor((width - plotSize) / 2) + 8;
      const plotTop = Math.floor((height - plotSize) / 2) - 4;

      const toX = (g1: number) => plotLeft + ((g1 - AXIS_MIN) / AXIS_RANGE) * plotSize;
      const toY = (g2: number) => plotTop + ((AXIS_MAX - g2) / AXIS_RANGE) * plotSize;

      // Clip inside plot area for shaded stability hyperbolas & grid
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotLeft, plotTop, plotSize, plotSize);
      ctx.clip();

      // 1. Shade Stable Hyperbola Zones: 0 <= g1 * g2 <= 1 in Quadrants I & III
      // Quadrant I: g1 in [0, 1.5], g2 in [0, min(1.5, 1/g1)]
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(0));
      ctx.lineTo(toX(0), toY(AXIS_MAX));
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const g1 = (i / steps) * AXIS_MAX;
        const g2 = g1 <= 1 / AXIS_MAX ? AXIS_MAX : 1 / g1;
        ctx.lineTo(toX(g1), toY(g2));
      }
      ctx.lineTo(toX(AXIS_MAX), toY(0));
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fill();

      // Quadrant III: g1 in [-1.5, 0], g2 in [max(-1.5, 1/g1), 0]
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(0));
      ctx.lineTo(toX(0), toY(AXIS_MIN));
      for (let i = 0; i <= steps; i++) {
        const g1 = -(i / steps) * AXIS_MAX;
        const g2 = g1 >= 1 / AXIS_MIN ? AXIS_MIN : 1 / g1;
        ctx.lineTo(toX(g1), toY(g2));
      }
      ctx.lineTo(toX(AXIS_MIN), toY(0));
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fill();

      // 2. Gridlines at 0.5 intervals
      const ticks = [-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5];
      ticks.forEach((val) => {
        const isOrigin = val === 0;
        ctx.strokeStyle = isOrigin
          ? 'rgba(148, 163, 184, 0.55)'
          : 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = isOrigin ? 1.25 : 1;

        ctx.beginPath();
        ctx.moveTo(toX(val), plotTop);
        ctx.lineTo(toX(val), plotTop + plotSize);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(plotLeft, toY(val));
        ctx.lineTo(plotLeft + plotSize, toY(val));
        ctx.stroke();
      });

      // Faint symmetric diagonal g1 = g2
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(AXIS_MIN), toY(AXIS_MIN));
      ctx.lineTo(toX(AXIS_MAX), toY(AXIS_MAX));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // 3. Crisp Hyperbola Boundary Curves (g1 * g2 = 1)
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
      ctx.lineWidth = 1.6;

      // Q1 hyperbola
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const g1 = 1 / AXIS_MAX + (i / steps) * (AXIS_MAX - 1 / AXIS_MAX);
        const g2 = 1 / g1;
        if (i === 0) ctx.moveTo(toX(g1), toY(g2));
        else ctx.lineTo(toX(g1), toY(g2));
      }
      ctx.stroke();

      // Q3 hyperbola
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const g1 = AXIS_MIN + (i / steps) * (1 / AXIS_MIN - AXIS_MIN);
        const g2 = 1 / g1;
        if (i === 0) ctx.moveTo(toX(g1), toY(g2));
        else ctx.lineTo(toX(g1), toY(g2));
      }
      ctx.stroke();

      // Classic resonator landmark reference dots
      const landmarks = [
        { g1: 0, g2: 0, label: 'Confocal', dx: 6, dy: -6, align: 'left' as CanvasTextAlign },
        { g1: 1, g2: 1, label: 'Planar', dx: -6, dy: -7, align: 'right' as CanvasTextAlign },
        { g1: -1, g2: -1, label: 'Concentric', dx: 6, dy: 12, align: 'left' as CanvasTextAlign },
      ];
      ctx.font = '400 9.5px "IBM Plex Mono", monospace';
      landmarks.forEach((lm) => {
        const lx = toX(lm.g1);
        const ly = toY(lm.g2);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = lm.align;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.fillText(lm.label, lx + lm.dx, ly + lm.dy);
      });

      // Stable region label
      ctx.font = '500 9.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.textAlign = 'left';
      ctx.fillText('STABLE (0≤g₁g₂≤1)', toX(0.08), toY(0.12));

      // 4. Live Operating Point (g1, g2) Crosshair
      const isOutOfBounds =
        p.g1 < AXIS_MIN || p.g1 > AXIS_MAX || p.g2 < AXIS_MIN || p.g2 > AXIS_MAX;
      const clampedG1 = Math.max(AXIS_MIN + 0.04, Math.min(AXIS_MAX - 0.04, p.g1));
      const clampedG2 = Math.max(AXIS_MIN + 0.04, Math.min(AXIS_MAX - 0.04, p.g2));
      const px = toX(clampedG1);
      const py = toY(clampedG2);

      const pointColor =
        p.status === 'UNSTABLE'
          ? '#ef4444'
          : p.status === 'MARGINALLY STABLE'
          ? '#f59e0b'
          : '#34d399';
      const pointRgb =
        p.status === 'UNSTABLE'
          ? '239, 68, 68'
          : p.status === 'MARGINALLY STABLE'
          ? '245, 158, 11'
          : '52, 211, 153';

      // Hairline coordinate projection lines
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = `rgba(${pointRgb}, 0.55)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, plotTop);
      ctx.lineTo(px, plotTop + plotSize);
      ctx.moveTo(plotLeft, py);
      ctx.lineTo(plotLeft + plotSize, py);
      ctx.stroke();
      ctx.restore();

      // Subtle breathing reticle ring
      const pulse = 9 + Math.sin(t * 3.8) * 2.2;
      ctx.beginPath();
      ctx.arc(px, py, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${pointRgb}, 0.45)`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glowing crosshair center
      ctx.save();
      ctx.shadowColor = `rgba(${pointRgb}, 0.95)`;
      ctx.shadowBlur = 12;
      ctx.fillStyle = pointColor;
      ctx.beginPath();
      ctx.arc(px, py, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Coordinate callout tag next to crosshair
      const coordText = isOutOfBounds
        ? `(${p.g1.toFixed(2)}, ${p.g2.toFixed(2)}) ↗`
        : `(${p.g1.toFixed(2)}, ${p.g2.toFixed(2)})`;
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      const textW = ctx.measureText(coordText).width;
      const offsetX = px + textW + 22 > plotLeft + plotSize ? -(textW + 14) : 12;
      const offsetY = py - 24 < plotTop ? 20 : -10;
      ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
      ctx.fillRect(px + offsetX - 4, py + offsetY - 11, textW + 8, 15);
      ctx.strokeStyle = `rgba(${pointRgb}, 0.6)`;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + offsetX - 4, py + offsetY - 11, textW + 8, 15);
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'left';
      ctx.fillText(coordText, px + offsetX, py + offsetY);

      ctx.restore(); // end clip

      // Plot frame border
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(plotLeft, plotTop, plotSize, plotSize);

      // Axis tick labels outside frame
      ctx.font = '400 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      const labelTicks = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5];
      labelTicks.forEach((v) => {
        ctx.textAlign = 'center';
        ctx.fillText(v === 0 ? '0' : v.toFixed(1), toX(v), plotTop + plotSize + 15);

        ctx.textAlign = 'right';
        ctx.fillText(v === 0 ? '0' : v.toFixed(1), plotLeft - 7, toY(v) + 3.5);
      });

      // Axis titles
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.fillText('g₁ = 1 − L/R₁', plotLeft + plotSize / 2, plotTop + plotSize + 29);

      ctx.save();
      ctx.translate(13, plotTop + plotSize / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('g₂ = 1 − L/R₂', 0, 0);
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

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[270px] sm:h-[290px] rounded-xl overflow-hidden border border-slate-800/90 bg-[#050811]"
    >
      <canvas
        ref={canvasElRef}
        aria-label="g1 versus g2 laser resonator stability diagram canvas"
        className="block w-full h-full"
      />
    </div>
  );
};
