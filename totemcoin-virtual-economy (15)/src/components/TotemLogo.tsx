import React from 'react';

interface TotemLogoProps {
  className?: string;
  size?: number;
}

export const TotemLogo: React.FC<TotemLogoProps> = ({ className = '', size = 48 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`filter drop-shadow-[0_0_12px_rgba(168,85,247,0.5)] ${className}`}
    >
      {/* Left Wing (Minecraft blocky purple-shaded wings) */}
      <rect x="14" y="32" width="16" height="16" rx="2" fill="#8b5cf6" stroke="#c084fc" strokeWidth="1.5" />
      <rect x="18" y="36" width="8" height="8" rx="1" fill="#a78bfa" />

      {/* Right Wing */}
      <rect x="70" y="32" width="16" height="16" rx="2" fill="#8b5cf6" stroke="#c084fc" strokeWidth="1.5" />
      <rect x="74" y="36" width="8" height="8" rx="1" fill="#a78bfa" />

      {/* Connection Bridge (Behind wings) */}
      <rect x="25" y="36" width="50" height="8" fill="#7c3aed" />

      {/* Central Totem Face (Minecraft style head) */}
      <rect x="34" y="16" width="32" height="32" rx="4" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="2" />
      {/* Glow effect inside face */}
      <rect x="36" y="18" width="28" height="28" rx="3" fill="#311066" />
      
      {/* Minecraft eyes (two square eyes) */}
      <rect x="40" y="24" width="6" height="6" rx="1" fill="#c084fc" />
      <rect x="54" y="24" width="6" height="6" rx="1" fill="#c084fc" />
      
      {/* Minecraft mouth/nose */}
      <rect x="47" y="34" width="6" height="6" rx="1" fill="#c084fc" />
      <rect x="49" y="36" width="2" height="4" fill="#a78bfa" />

      {/* Shield Badge below the face */}
      <path
        d="M34 46 L66 46 L66 54 L50 68 L34 54 Z"
        fill="#7c3aed"
        stroke="#c084fc"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M37 48 L63 48 L63 52 L50 65 L37 52 Z"
        fill="#4c1d95"
      />
      
      {/* "TC" letters inside shield */}
      <text
        x="50"
        y="57"
        fill="#ffffff"
        fontSize="11"
        fontWeight="900"
        fontFamily="system-ui, -apple-system, sans-serif"
        textAnchor="middle"
        className="tracking-tighter"
      >
        TC
      </text>
    </svg>
  );
};
