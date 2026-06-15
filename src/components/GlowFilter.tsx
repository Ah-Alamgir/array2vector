import React from 'react';

interface GlowFilterProps {
  glowIntensity: number;
}

export default function GlowFilter({ glowIntensity }: GlowFilterProps) {
  // Translate numeric intensity (1 to 5) into appropriate blur standard deviation
  const stdDev = glowIntensity * 1.5;

  return (
    <svg className="absolute w-0 h-0" aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0 }}>
      <defs>
        {/* Dynamic Glow Filter */}
        <filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
          {/* Main soft shadow glow */}
          <feGaussianBlur stdDeviation={stdDev} result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Extra strong glow for highlight/selection */}
        <filter id="active-neon-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={stdDev * 1.8} result="coloredBlur1"/>
          <feGaussianBlur in="SourceGraphic" stdDeviation={2} result="coloredBlur2"/>
          <feMerge>
            <feMergeNode in="coloredBlur1" />
            <feMergeNode in="coloredBlur2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Crisp laser edge glow */}
        <filter id="laser-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2" result="blur1" />
          <feGaussianBlur stdDeviation="4" result="blur2" />
          <feMerge>
            <feMergeNode in="blur2" />
            <feMergeNode in="blur1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Grid Background Patterns */}
        <radialGradient id="grid-vignette" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#0a0a14" stopOpacity="0" />
          <stop offset="60%" stopColor="#07070d" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#020205" stopOpacity="0.95" />
        </radialGradient>

        {/* Translucent area gradients */}
        <linearGradient id="glow-grad-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient id="glow-grad-pink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff007f" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#ff007f" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient id="glow-grad-green" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#39ff14" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#39ff14" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient id="glow-grad-yellow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffb700" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#ffb700" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient id="glow-grad-purple" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8a2be2" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#8a2be2" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient id="glow-grad-orange" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff4500" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#ff4500" stopOpacity="0.02" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Map general hex colors to corresponding gradient SVG IDs
export function getAreaGradientId(colorHex: string) {
  const norm = colorHex.toLowerCase();
  if (norm.includes('00f0ff')) return 'url(#glow-grad-cyan)';
  if (norm.includes('ff007f')) return 'url(#glow-grad-pink)';
  if (norm.includes('39ff14')) return 'url(#glow-grad-green)';
  if (norm.includes('ffb700')) return 'url(#glow-grad-yellow)';
  if (norm.includes('8a2be2')) return 'url(#glow-grad-purple)';
  if (norm.includes('ff4500')) return 'url(#glow-grad-orange)';
  return 'none';
}
