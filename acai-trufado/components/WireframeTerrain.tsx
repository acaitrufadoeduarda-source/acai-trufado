"use client";

import { useEffect, useRef } from "react";

export default function WireframeTerrain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);
  const offsetRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const COLS = 28, ROWS = 14;

    const noise = (x: number, y: number, t: number) =>
      Math.sin(x * 0.4 + t * 0.8) * 0.5 +
      Math.sin(y * 0.6 + t * 0.5) * 0.3 +
      Math.sin((x + y) * 0.3 + t * 0.6) * 0.2;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      offsetRef.current += 0.012;
      const t = offsetRef.current;

      const cellW = canvas.width  / (COLS - 1);
      const cellH = canvas.height / (ROWS - 1);
      const amplitude = canvas.height * 0.22;
      const baseY     = canvas.height * 0.6;

      ctx.lineWidth = 0.6;

      // rows — violet/purple gradient matching logo
      for (let row = 0; row < ROWS; row++) {
        ctx.beginPath();
        const depth = row / ROWS;
        // blend from violet (rows far) to rose (rows close)
        const r = Math.round(100 + depth * 133);
        const g = Math.round(10  + depth * 20);
        const b = Math.round(180 - depth * 40);
        const alpha = 0.06 + depth * 0.22;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;

        for (let col = 0; col < COLS; col++) {
          const x = col * cellW;
          const n = noise(col * 0.5, row * 0.5, t);
          const y = baseY - row * cellH * 0.35 + n * amplitude * depth;
          col === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // columns — rose-pink tone
      for (let col = 0; col < COLS; col++) {
        ctx.beginPath();
        for (let row = 0; row < ROWS; row++) {
          const x = col * cellW;
          const n = noise(col * 0.5, row * 0.5, t);
          const depth = row / ROWS;
          const y = baseY - row * cellH * 0.35 + n * amplitude * depth;
          ctx.strokeStyle = `rgba(233, 30, 140, ${0.03 + depth * 0.09})`;
          row === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full" style={{ display: "block" }} />;
}
