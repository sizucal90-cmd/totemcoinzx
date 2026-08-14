import React from 'react';
import { Coins } from 'lucide-react';

interface CurrencyIconProps {
  className?: string;
  size?: number;
}

export const CurrencyIcon: React.FC<CurrencyIconProps> = ({ className = '', size = 16 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block filter drop-shadow-[0_1px_4px_rgba(251,191,36,0.3)] ${className}`}
    >
      {/* Back/Left Coin */}
      <circle cx="9.5" cy="10.5" r="7" fill="#b45309" stroke="#78350f" strokeWidth="1" />
      <circle cx="9.5" cy="10.5" r="5" fill="#d97706" />
      <circle cx="9.5" cy="10.5" r="3" fill="#f59e0b" />
      {/* Inner detailing representing "T" */}
      <path d="M8 8.5h3M9.5 8.5V12" stroke="#78350f" strokeWidth="1" strokeLinecap="round" />

      {/* Front/Right Coin overlapping */}
      <circle cx="14.5" cy="13.5" r="7" fill="#78350f" stroke="#451a03" strokeWidth="1" />
      <circle cx="14.5" cy="13.5" r="5.5" fill="#b45309" stroke="#78350f" strokeWidth="1" />
      <circle cx="14.5" cy="13.5" r="4" fill="#d97706" />
      <circle cx="14.5" cy="13.5" r="2.5" fill="#f59e0b" />
      {/* Inner detailing representing "C" */}
      <path d="M15.5 12h-1.5v3h1.5" stroke="#78350f" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
};
