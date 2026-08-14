import React, { useState } from 'react';

interface MarketChartProps {
  onBuyTC: () => void;
  onSellTC: () => void;
}

export const MarketChart: React.FC<MarketChartProps> = ({ onBuyTC, onSellTC }) => {
  const [timeframe, setTimeframe] = useState<'1H' | '1D' | '7D' | '1M'>('1H');
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number; price: string; time: string } | null>(null);

  // Timeframe chart paths
  const chartData: Record<string, { path: string; fillPath: string; points: { time: string; price: string; x: number; y: number }[] }> = {
    '1H': {
      path: 'M0 120 Q 50 110, 80 130 T 150 90 T 220 70 T 300 100 T 400 40',
      fillPath: 'M0 120 Q 50 110, 80 130 T 150 90 T 220 70 T 300 100 T 400 40 V 150 H 0 Z',
      points: [
        { time: '19:00', price: '0.2610 TC', x: 0, y: 120 },
        { time: '19:15', price: '0.2625 TC', x: 80, y: 130 },
        { time: '19:30', price: '0.2638 TC', x: 150, y: 90 },
        { time: '19:45', price: '0.2630 TC', x: 220, y: 70 },
        { time: '20:00', price: '0.2642 TC', x: 400, y: 40 },
      ]
    },
    '1D': {
      path: 'M0 140 Q 60 100, 120 110 T 220 50 T 310 80 T 400 30',
      fillPath: 'M0 140 Q 60 100, 120 110 T 220 50 T 310 80 T 400 30 V 150 H 0 Z',
      points: [
        { time: '00:00', price: '0.2520 TC', x: 0, y: 140 },
        { time: '06:00', price: '0.2580 TC', x: 120, y: 110 },
        { time: '12:00', price: '0.2670 TC', x: 220, y: 50 },
        { time: '18:00', price: '0.2615 TC', x: 310, y: 80 },
        { time: 'Now', price: '0.2642 TC', x: 400, y: 30 },
      ]
    },
    '7D': {
      path: 'M0 130 Q 80 140, 160 80 T 280 60 T 400 20',
      fillPath: 'M0 130 Q 80 140, 160 80 T 280 60 T 400 20 V 150 H 0 Z',
      points: [
        { time: 'Mon', price: '0.2350 TC', x: 0, y: 130 },
        { time: 'Wed', price: '0.2480 TC', x: 160, y: 80 },
        { time: 'Fri', price: '0.2590 TC', x: 280, y: 60 },
        { time: 'Today', price: '0.2642 TC', x: 400, y: 20 },
      ]
    },
    '1M': {
      path: 'M0 110 Q 100 130, 200 90 T 300 40 T 400 15',
      fillPath: 'M0 110 Q 100 130, 200 90 T 300 40 T 400 15 V 150 H 0 Z',
      points: [
        { time: 'Jul 12', price: '0.2100 TC', x: 0, y: 110 },
        { time: 'Jul 26', price: '0.2340 TC', x: 200, y: 90 },
        { time: 'Aug 05', price: '0.2510 TC', x: 300, y: 40 },
        { time: 'Aug 12', price: '0.2642 TC', x: 400, y: 15 },
      ]
    }
  };

  const currentData = chartData[timeframe];

  return (
    <div className="bg-[#12042d]/60 border border-white/10 rounded-2xl p-4 sm:p-6 flex flex-col shadow-inner relative overflow-hidden">
      <div className="flex justify-between items-start mb-4 sm:mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-white">TotemCoin Market Index</h2>
            <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded font-mono">
              TC / DONUT
            </span>
          </div>
          <p className="text-xs opacity-50 text-purple-200">Real-time DonutSMP virtual conversion rate</p>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xl sm:text-2xl font-mono text-purple-300 font-bold tracking-tight">
            0.2642
          </span>
          <span className="text-[10px] sm:text-xs text-green-400 font-bold flex items-center gap-1 font-mono">
            ▲ +0.0024 (0.91%)
          </span>
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div 
        className="flex-1 relative flex items-end min-h-[140px] cursor-crosshair group"
        onMouseLeave={() => setHoverPoint(null)}
      >
        <svg className="w-full h-full overflow-visible" viewBox="0 0 400 150" preserveAspectRatio="none">
          <defs>
            <linearGradient id="grad1" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" style={{ stopColor: '#A855F7', stopOpacity: 0.3 }} />
              <stop offset="100%" style={{ stopColor: '#A855F7', stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <path d={currentData.fillPath} fill="url(#grad1)" />
          <path
            d={currentData.path}
            fill="none"
            stroke="#A855F7"
            strokeWidth="3"
            strokeLinecap="round"
            className="transition-all duration-500"
          />

          {/* Interactive data points */}
          {currentData.points.map((pt, idx) => (
            <g key={idx} className="cursor-pointer" onMouseEnter={() => setHoverPoint(pt)}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="5"
                className="fill-purple-500 stroke-white stroke-2 hover:r-7 transition-all"
              />
            </g>
          ))}
        </svg>

        {/* Grid lines */}
        <div className="absolute inset-0 grid grid-cols-6 pointer-events-none opacity-10">
          <div className="border-r border-white"></div>
          <div className="border-r border-white"></div>
          <div className="border-r border-white"></div>
          <div className="border-r border-white"></div>
          <div className="border-r border-white"></div>
        </div>

        {/* Tooltip */}
        {hoverPoint && (
          <div
            className="absolute bg-[#12042d] border border-purple-500/40 p-2 rounded-lg text-xs font-mono shadow-xl pointer-events-none z-30 transform -translate-x-1/2 -translate-y-full mb-2"
            style={{ left: `${(hoverPoint.x / 400) * 100}%`, top: `${(hoverPoint.y / 150) * 100}%` }}
          >
            <p className="text-purple-300 font-bold">{hoverPoint.price}</p>
            <p className="text-[10px] text-white/60">{hoverPoint.time}</p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex gap-1 bg-black/40 p-1 rounded-xl border border-white/5">
          {(['1H', '1D', '7D', '1M'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                timeframe === tf
                  ? 'bg-purple-500 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                  : 'text-purple-200/60 hover:text-white hover:bg-white/5'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="flex gap-2 ml-auto">
          <button
            onClick={onBuyTC}
            className="px-5 py-2 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs font-bold text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all transform active:scale-95"
          >
            BUY TC
          </button>
          <button
            onClick={onSellTC}
            className="px-5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-purple-100 transition-all active:scale-95"
          >
            SELL TC
          </button>
        </div>
      </div>
    </div>
  );
};
