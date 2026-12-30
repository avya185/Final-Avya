import React, { useEffect, useRef } from 'react';

interface WorkspaceBackgroundProps {
  theme: 'light' | 'dark';
}

interface NodePt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  accent: boolean;
}

interface Pulse {
  a: number;
  b: number;
  t: number;
  speed: number;
}

/**
 * Simple, lightweight, cool techy animated backdrop for #login, #signup, and #dashboard.
 * Uses GPU-composited CSS grid/glow drift + a crisp low-cost 2D Canvas neural mesh
 * with drifting nodes, soft connecting lines, occasional data pulses, and subtle cursor link.
 */
export default function WorkspaceBackground({ theme }: WorkspaceBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef<'light' | 'dark'>(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let nodes: NodePt[] = [];
    let pulses: Pulse[] = [];
    const pointer = { x: -9999, y: -9999, active: false };
    let lastTime = performance.now();

    const initNodes = () => {
      const area = width * height;
      const count = Math.max(22, Math.min(54, Math.round(area / 26000)));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.38,
        vy: (Math.random() - 0.5) * 0.38,
        r: i % 5 === 0 ? 2.4 : 1.55 + Math.random() * 0.6,
        accent: i % 3 === 0,
      }));
      pulses = [];
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initNodes();
    };

    const maxDist = () => (width < 640 ? 115 : 155);

    const draw = (now: number) => {
      const dt = Math.min(48, Math.max(8, now - lastTime));
      lastTime = now;
      const step = prefersReduced ? 0 : dt / 16.67;

      const isDark = themeRef.current === 'dark';
      ctx.clearRect(0, 0, width, height);

      const linkDist = maxDist();
      const linkDistSq = linkDist * linkDist;

      // Advance node positions
      for (const n of nodes) {
        n.x += n.vx * step;
        n.y += n.vy * step;
        if (n.x < -12) n.x = width + 12;
        else if (n.x > width + 12) n.x = -12;
        if (n.y < -12) n.y = height + 12;
        else if (n.y > height + 12) n.y = -12;
      }

      // Draw connecting lines
      ctx.lineWidth = isDark ? 1 : 0.9;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq > linkDistSq) continue;

          const dist = Math.sqrt(dSq);
          const alpha = (1 - dist / linkDist) * (isDark ? 0.28 : 0.16);
          ctx.strokeStyle =
            a.accent || b.accent
              ? isDark
                ? `rgba(200, 120, 248, ${alpha})`
                : `rgba(88, 32, 144, ${alpha})`
              : isDark
              ? `rgba(184, 184, 184, ${alpha})`
              : `rgba(88, 32, 144, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          // Occasionally spawn a travelling data pulse along an active link
          if (!prefersReduced && pulses.length < 10 && Math.random() < 0.00055 * step) {
            pulses.push({ a: i, b: j, t: 0, speed: 0.014 + Math.random() * 0.018 });
          }
        }

        // Subtle pointer constellation link
        if (pointer.active) {
          const pdx = a.x - pointer.x;
          const pdy = a.y - pointer.y;
          const pDist = Math.sqrt(pdx * pdx + pdy * pdy);
          const pMax = width < 640 ? 120 : 185;
          if (pDist < pMax) {
            const pAlpha = (1 - pDist / pMax) * (isDark ? 0.36 : 0.22);
            ctx.strokeStyle = isDark
              ? `rgba(200, 120, 248, ${pAlpha})`
              : `rgba(88, 32, 144, ${pAlpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw travelling data pulses
      if (!prefersReduced) {
        const nextPulses: Pulse[] = [];
        for (const p of pulses) {
          const na = nodes[p.a];
          const nb = nodes[p.b];
          if (!na || !nb) continue;
          const dx = na.x - nb.x;
          const dy = na.y - nb.y;
          if (dx * dx + dy * dy > linkDistSq * 1.15) continue;

          p.t += p.speed * step;
          if (p.t >= 1) continue;

          const px = na.x + (nb.x - na.x) * p.t;
          const py = na.y + (nb.y - na.y) * p.t;
          const fade = Math.sin(p.t * Math.PI);

          ctx.fillStyle = isDark
            ? `rgba(200, 120, 248, ${0.85 * fade})`
            : `rgba(88, 32, 144, ${0.7 * fade})`;
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isDark
            ? `rgba(200, 120, 248, ${0.22 * fade})`
            : `rgba(88, 32, 144, ${0.18 * fade})`;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fill();

          nextPulses.push(p);
        }
        pulses = nextPulses;
      }

      // Draw node dots
      for (const n of nodes) {
        ctx.fillStyle = n.accent
          ? isDark
            ? 'rgba(200, 120, 248, 0.72)'
            : 'rgba(88, 32, 144, 0.55)'
          : isDark
          ? 'rgba(200, 120, 248, 0.62)'
          : 'rgba(88, 32, 144, 0.45)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp pure solid cursor indicator (no gradient)
      if (pointer.active) {
        ctx.strokeStyle = isDark ? 'rgba(200, 120, 248, 0.28)' : 'rgba(88, 32, 144, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (!prefersReduced && !document.hidden) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const handleMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const handleLeave = () => {
      pointer.active = false;
    };
    const handleVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else if (!prefersReduced) {
        lastTime = performance.now();
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    rafId = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerleave', handleLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerleave', handleLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="mvx-ws-stage pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Slowly drifting tech micro-grid */}
      <div className="mvx-ws-grid" />

      {/* Two gentle floating aurora orbs */}
      <div className="mvx-ws-orb mvx-ws-orb-a" />
      <div className="mvx-ws-orb mvx-ws-orb-b" />

      {/* Whisper-soft vertical scanner beam */}
      <div className="mvx-ws-scanline" />

      {/* Lightweight live neural mesh + data pulses */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
