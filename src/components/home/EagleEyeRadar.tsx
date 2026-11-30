"use client";

import React, { useState, useRef } from "react";
import { EagleLogo } from "@/components/ui/EagleLogo";

export function EagleEyeRadar() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setMousePos({ x: x * 18, y: y * 18 });
  }

  function handleMouseLeave() {
    setMousePos({ x: 0, y: 0 });
  }

  // Calculate 3D tilt angles
  const tiltX = -mousePos.y * 1.2;
  const tiltY = mousePos.x * 1.2;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden"
      style={{ perspective: "1000px" }}
    >
      {/* Dynamic Concentric Radar Rings & Vector Grid */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        aria-hidden="true"
        style={{
          transform: `rotateX(${tiltX * 0.5}deg) rotateY(${tiltY * 0.5}deg)`,
          transition: "transform 300ms ease-out",
        }}
      >
        {/* Ring 1 - Outer */}
        <div
          className="absolute h-72 w-72 rounded-full border border-[var(--color-brown-gold)]/15 transition-transform duration-300 ease-out"
          style={{
            transform: `translate(${mousePos.x * 0.4}px, ${mousePos.y * 0.4}px)`,
          }}
        />

        {/* Ring 2 - Middle with dashed ticks */}
        <div
          className="absolute h-56 w-56 rounded-full border border-[var(--color-brown-gold)]/25 transition-transform duration-300 ease-out"
          style={{
            transform: `translate(${mousePos.x * 0.8}px, ${mousePos.y * 0.8}px)`,
          }}
        />

        {/* Ring 3 - Inner precision rotation */}
        <div
          className="absolute h-40 w-40 transition-transform duration-300 ease-out"
          style={{
            transform: `translate(${mousePos.x * 1.2}px, ${mousePos.y * 1.2}px)`,
          }}
        >
          <div className="h-full w-full rounded-full border border-dashed border-[var(--color-brown-gold)]/35 animate-[spin_60s_linear_infinite]" />
        </div>

        {/* Crosshair Vectors */}
        <div className="absolute h-72 w-px bg-gradient-to-b from-transparent via-[var(--color-brown-gold)]/20 to-transparent" />
        <div className="absolute w-72 h-px bg-gradient-to-r from-transparent via-[var(--color-brown-gold)]/20 to-transparent" />

        {/* Ambient Radar Sweep Beam (Conic Gradient) */}
        <div
          className="absolute h-64 w-64 rounded-full animate-radar-sweep pointer-events-none opacity-30"
          style={{
            background:
              "conic-gradient(from 0deg at 50% 50%, rgba(184, 115, 51, 0.4) 0deg, rgba(184, 115, 51, 0.05) 45deg, transparent 90deg, transparent 360deg)",
          }}
        />

        {/* Ambient Focal Glow */}
        <div
          className="absolute h-48 w-48 rounded-full bg-[var(--color-brown-gold)]/10 blur-2xl transition-transform duration-300 ease-out"
          style={{
            transform: `translate(${mousePos.x * 1.5}px, ${mousePos.y * 1.5}px)`,
          }}
        />

        {/* Subtle Horizontal Scanline Sweep */}
        <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[var(--color-brown-gold)]/25 to-transparent animate-scanline pointer-events-none" />
      </div>

      {/* Center Eagle Logo with 3D Parallax Tilt */}
      <div
        className="relative z-10 transition-transform duration-300 ease-out"
        style={{
          transform: `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translate(${mousePos.x}px, ${mousePos.y}px)`,
        }}
      >
        <EagleLogo
          size={210}
          color="var(--color-white)"
          accentColor="var(--color-brown-gold)"
        />
      </div>

      {/* Telemetry Status Line */}
      <div className="relative z-10 mt-5 flex items-center gap-2 rounded-full bg-black/50 px-3.5 py-1.5 text-[10px] font-mono tracking-wider text-[var(--color-brown-gold)] border border-[var(--color-brown-gold)]/25 backdrop-blur-md shadow-lg">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        </span>
        <span className="font-semibold text-white/90">EAGLE_EYE: ACTIVE</span>
        <span className="text-stone-500">|</span>
        <span>LAT: 9.03° N · LON: 38.74° E (ADDIS ABABA)</span>
      </div>
    </div>
  );
}
