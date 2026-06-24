"use client";

import { useRef, MouseEvent } from "react";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hoverTilt?: boolean;
  style?: React.CSSProperties;
}

export default function GlassCard({ children, className = "", hoverTilt = true, style: extraStyle }: GlassCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const onMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!hoverTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rx = ((e.clientY - cy) / (rect.height / 2)) * 6;
    const ry = -((e.clientX - cx) / (rect.width / 2)) * 6;
    cardRef.current.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.02)`;
  };

  const onMouseLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = "perspective(800px) rotateX(0) rotateY(0) scale(1)";
    cardRef.current.style.boxShadow = "none";
    cardRef.current.style.borderColor = "rgba(255, 0, 127, 0.14)";
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className={`relative overflow-hidden ${className}`}
      style={{
        background: "rgba(45, 10, 61, 0.6)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        border: "1px solid rgba(255, 0, 127, 0.14)",
        borderRadius: "16px",
        transition: "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease",
        boxShadow: "none",
        ...extraStyle,
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget;
        el.style.boxShadow = "0 0 32px rgba(255, 0, 127, 0.12), inset 0 1px 0 rgba(255, 180, 220, 0.12)";
        el.style.borderColor = "rgba(255, 0, 127, 0.35)";
      }}
    >
      {/* pink-tinted shine overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(135deg, rgba(255, 100, 180, 0.07) 0%, transparent 55%)",
          borderRadius: "inherit",
          pointerEvents: "none",
        }}
      />
      {children}
    </div>
  );
}
