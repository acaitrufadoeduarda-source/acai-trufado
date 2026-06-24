"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  radius: number; opacity: number;
  pulseSpeed: number; pulseOffset: number;
  // 0 = pink/magenta, 1 = gold, 2 = white sparkle
  type: 0 | 1 | 2;
}

const COLORS = [
  (a: number) => `rgba(233, 30, 140, ${a})`,   // rosa primário (logo)
  (a: number) => `rgba(245, 166, 35, ${a})`,    // dourado "Trufado" (logo)
  (a: number) => `rgba(255, 220, 240, ${a})`,   // branco rosado suave
];

export default function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -999, y: -999 });
  const animRef  = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const COUNT = isMobile ? 55 : 130;

    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    particlesRef.current = Array.from({ length: COUNT }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      radius: Math.random() * 1.6 + 0.3,
      opacity: Math.random() * 0.55 + 0.15,
      pulseSpeed: Math.random() * 0.018 + 0.004,
      pulseOffset: Math.random() * Math.PI * 2,
      type: ([0, 0, 1, 1, 2][Math.floor(Math.random() * 5)]) as 0 | 1 | 2,
    }));

    const draw = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const particles = particlesRef.current;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      // connections — only between same-type pink particles
      for (let i = 0; i < particles.length; i++) {
        if (particles[i].type !== 0) continue;
        for (let j = i + 1; j < particles.length; j++) {
          if (particles[j].type !== 0) continue;
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const d  = Math.sqrt(dx * dx + dy * dy);
          if (d < 90) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(233, 30, 140, ${0.07 * (1 - d / 90)})`;
            ctx.lineWidth = 0.4;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        const pulse = Math.sin(time * p.pulseSpeed + p.pulseOffset) * 0.3 + 0.7;

        // mouse attraction
        const dx = mx - p.x, dy = my - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 160 && dist > 0) {
          const force = (160 - dist) / 160;
          p.vx += (dx / dist) * force * 0.012;
          p.vy += (dy / dist) * force * 0.012;
        }
        p.vx *= 0.98; p.vy *= 0.98;
        p.x += p.vx;  p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;  if (p.x > canvas.width)  p.x = 0;
        if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;

        const col = COLORS[p.type];
        const r   = p.radius * pulse;

        // sparkle cross for gold/white types
        if (p.type > 0 && p.radius > 1) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.strokeStyle = col(p.opacity * pulse * 0.8);
          ctx.lineWidth   = 0.6;
          ctx.beginPath(); ctx.moveTo(-r * 2.5, 0); ctx.lineTo(r * 2.5, 0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, -r * 2.5); ctx.lineTo(0, r * 2.5); ctx.stroke();
          ctx.restore();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = col(p.opacity * pulse);
        ctx.fill();

        // soft glow halo
        if (p.radius > 1) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 3.5, 0, Math.PI * 2);
          ctx.fillStyle = col(0.025 * pulse);
          ctx.fill();
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);

    const onMove = (e: MouseEvent) => { mouseRef.current.x = e.clientX; mouseRef.current.y = e.clientY; };
    const onTouch = (e: TouchEvent) => {
      if (e.touches[0]) { mouseRef.current.x = e.touches[0].clientX; mouseRef.current.y = e.touches[0].clientY; }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onTouch, { passive: true });

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onTouch);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }} />;
}
