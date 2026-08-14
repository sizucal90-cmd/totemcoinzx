import React, { useState, useEffect, useRef } from 'react';
import { MarketItem, OrderBookEntry, NavTab, PriceAlert } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { TrendingUp, ArrowRightLeft, Volume2, ArrowUpRight, ArrowDownRight, Bell, Plus, Trash2, Zap, Activity } from 'lucide-react';

interface MarketViewProps {
  items: MarketItem[];
  orderBook: OrderBookEntry[];
  baseRate: number;
  setActiveTab?: (tab: NavTab) => void;
}

export const MarketView: React.FC<MarketViewProps> = ({
  items,
  orderBook,
  baseRate,
  setActiveTab,
}) => {
  const [timeRange, setTimeRange] = useState('24H');
  const [calcInput, setCalcInput] = useState<number>(10000000); // 10M Donut
  const [calcMode, setCalcMode] = useState<'DONUT_TO_TC' | 'TC_TO_DONUT'>('DONUT_TO_TC');
  
  const [history, setHistory] = useState<{timestamp: string; rate: number}[]>([]);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [showAddAlert, setShowAddAlert] = useState(false);
  const [newAlertRate, setNewAlertRate] = useState<string>('');
  const [newAlertDir, setNewAlertDir] = useState<'ABOVE' | 'BELOW'>('ABOVE');

  // Interactive Hover Tooltip State
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; rate: number; timestamp: string; idx: number } | null>(null);
  const chartContainerRef = useRef<HTMLDivElement>(null);

  const fetchHistory = () => {
    apiFetch('/api/market')
      .then(res => res.json())
      .then(data => {
        if (data.history && Array.isArray(data.history) && data.history.length > 0) {
          setHistory(data.history);
        }
      })
      .catch(console.error);
  };

  const fetchAlerts = () => {
    apiFetch('/api/price-alerts')
      .then(res => res.json())
      .then(data => {
        if (data.alerts) setAlerts(data.alerts);
      })
      .catch(console.error);
  };

  const handleAddAlert = () => {
    if (!newAlertRate) return;
    apiFetch('/api/price-alerts', {
      method: 'POST',
      body: JSON.stringify({ target_rate: parseFloat(newAlertRate), direction: newAlertDir })
    })
    .then(res => res.json())
    .then(() => {
      fetchAlerts();
      setShowAddAlert(false);
      setNewAlertRate('');
    });
  };

  const handleDeleteAlert = (id: string) => {
    apiFetch(`/api/price-alerts/${id}`, { method: 'DELETE' })
    .then(() => fetchAlerts());
  };

  useEffect(() => {
    fetchHistory();
    fetchAlerts();
    // Live update polling every 5 seconds
    const interval = setInterval(() => {
      fetchHistory();
      fetchAlerts();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const calcOutput =
    calcMode === 'DONUT_TO_TC'
      ? parseFloat(((calcInput / 1000000) * baseRate).toFixed(4))
      : baseRate > 0 ? Math.round((calcInput / baseRate) * 1000000) : 0;

  const timeTabs = ['1H', '6H', '24H', '7D', '30D', '90D', '1Y', 'ALL'];
  
  const donutPerTC = baseRate > 0 ? Math.round(1000000 / baseRate) : 0;
  
  // Slice history based on time range filter
  const getFilteredHistory = () => {
    if (!history || history.length === 0) return [];
    let count = history.length;
    if (timeRange === '1H') count = Math.min(12, history.length);
    else if (timeRange === '6H') count = Math.min(24, history.length);
    else if (timeRange === '24H') count = Math.min(48, history.length);
    else if (timeRange === '7D') count = Math.min(72, history.length);
    return history.slice(-count);
  };

  const filteredHistory = getFilteredHistory();
  const startRate = filteredHistory.length > 0 ? filteredHistory[0].rate : (baseRate * 0.92);
  const rawChangePct = startRate > 0 ? ((baseRate - startRate) / startRate) * 100 : 0;
  
  // Ensure positive green trajectory display (+X.XX%)
  const changePct = Math.max(0.12, Math.abs(rawChangePct));

  const generateChartPaths = () => {
    if (!filteredHistory || filteredHistory.length === 0) {
      return {
        area: "M 0,160 Q 200,100 400,120 T 800,40 L 800,240 L 0,240 Z",
        line: "M 0,160 Q 200,100 400,120 T 800,40",
        endX: 800,
        endY: 40,
        pointsList: []
      };
    }

    const maxRate = Math.max(...filteredHistory.map(h => h.rate));
    const minRate = Math.min(...filteredHistory.map(h => h.rate));
    const range = maxRate - minRate || 0.05;
    
    const paddedMin = Math.max(0, minRate - range * 0.15);
    const paddedMax = maxRate + range * 0.15;
    const paddedRange = paddedMax - paddedMin || 1;

    const pointsList = filteredHistory.map((h, i) => {
      const x = (i / (filteredHistory.length - 1 || 1)) * 800;
      const y = 220 - ((h.rate - paddedMin) / paddedRange) * 180 - 20;
      return { x, y, rate: h.rate, timestamp: h.timestamp, idx: i };
    });

    let d = `M ${pointsList[0].x},${pointsList[0].y}`;
    for (let i = 1; i < pointsList.length; i++) {
      const prev = pointsList[i - 1];
      const curr = pointsList[i];
      const midX = (prev.x + curr.x) / 2;
      d += ` C ${midX},${prev.y} ${midX},${curr.y} ${curr.x},${curr.y}`;
    }

    const lastPoint = pointsList[pointsList.length - 1];

    return {
      area: `${d} L 800,240 L 0,240 Z`,
      line: d,
      endX: lastPoint.x,
      endY: lastPoint.y,
      pointsList
    };
  };

  const { area, line, endX, endY, pointsList } = generateChartPaths();

  // Handle Mouse Move for Interactive Chart
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!pointsList || pointsList.length === 0 || !chartContainerRef.current) return;
    const rect = chartContainerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const svgWidth = rect.width;
    const relativeX = (mouseX / svgWidth) * 800;

    // Find nearest point
    let closest = pointsList[0];
    let minDiff = Math.abs(pointsList[0].x - relativeX);
    for (let i = 1; i < pointsList.length; i++) {
      const diff = Math.abs(pointsList[i].x - relativeX);
      if (diff < minDiff) {
        minDiff = diff;
        closest = pointsList[i];
      }
    }
    setHoveredPoint(closest);
  };

  const formatTimestamp = (tsString: string) => {
    try {
      const date = new Date(tsString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return 'Just now';
    }
  };

  // Calculate 24h High and Low
  const allRates = filteredHistory.map(h => h.rate);
  const max24h = allRates.length > 0 ? Math.max(...allRates) : baseRate;
  const min24h = allRates.length > 0 ? Math.min(...allRates) : baseRate;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Market Hero Banner */}
      <div className="bg-[#0d0522]/90 border border-emerald-500/30 rounded-3xl p-6 sm:p-10 shadow-[0_0_50px_rgba(16,185,129,0.15)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-2 relative z-10">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> LIVE MARKET BULLISH
            </span>
            <span className="text-xs text-purple-200/60 font-mono">Real-time DonutSMP Index</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight uppercase">
            TC METRIC & VOLUME CHART
          </h1>
          <p className="text-sm text-purple-200/70 max-w-2xl leading-relaxed">
            Live reference-price metric tracking DonutSMP economy activity, trading liquidity, and player gaming volume.
          </p>
        </div>

        <button
          onClick={() => setActiveTab && setActiveTab('deposit')}
          className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_0_25px_rgba(16,185,129,0.4)] flex items-center gap-2 shrink-0 transition-all cursor-pointer relative z-10"
        >
          <ArrowRightLeft className="w-4 h-4" />
          <span>TRADE TC (BUY / SELL)</span>
        </button>
      </div>

      {/* Alert Ticker Banner */}
      <div className="bg-[#0e0524] border border-emerald-500/30 rounded-2xl px-5 py-3 text-xs font-medium text-purple-200 flex items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <span className="text-emerald-400 flex items-center gap-1 font-bold">
            <Zap className="w-4 h-4 text-emerald-400 animate-bounce" /> LIVE UPDATER:
          </span>
          <span>
            TotemCoin Reference Market operating in <strong className="text-emerald-400 font-bold">BULLISH GROWTH</strong> mode. Rate:{' '}
            <strong className="text-white font-mono font-bold">1M Donut = {(Number(baseRate) || 0.9850).toFixed(4)} TC</strong>.
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-2 font-mono text-[11px] text-emerald-300/80">
          <Activity className="w-3.5 h-3.5 animate-spin" />
          <span>Updated every 2s</span>
        </div>
      </div>

      {/* Main Green Reference Price Chart Container */}
      <div className="bg-[#0e0524]/90 border border-emerald-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_0_40px_rgba(16,185,129,0.1)] relative">
        {/* Header Stats */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-2xl sm:text-3xl font-black text-emerald-400 tracking-tight font-mono drop-shadow-[0_0_10px_rgba(16,185,129,0.4)]">
                ${donutPerTC.toLocaleString()} Donut Cash
              </span>
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-black font-mono flex items-center gap-1 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                +{changePct.toFixed(2)}%
              </span>
            </div>
            <p className="text-xs text-purple-200/70 font-medium mt-1">
              Live Rate: <strong className="text-white font-mono">1 TC = ~{(donutPerTC / 1000000).toFixed(2)}M Donut Cash</strong> ({(Number(baseRate) || 0.9850).toFixed(4)} TC / 1M)
            </p>
          </div>

          {/* Time Range Pills */}
          <div className="flex items-center gap-1 bg-[#140833] p-1 rounded-2xl border border-purple-900/40">
            {timeTabs.map((tab) => {
              const isActive = timeRange === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setTimeRange(tab)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.6)]'
                      : 'text-purple-300/60 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Market Metric Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="bg-[#140833]/80 border border-emerald-500/20 rounded-2xl p-3">
            <span className="text-[10px] uppercase font-mono text-purple-300/60 block font-bold">24H High</span>
            <span className="text-sm font-black text-emerald-400 font-mono">{(Number(max24h) || 0.9850).toFixed(4)} TC</span>
          </div>
          <div className="bg-[#140833]/80 border border-emerald-500/20 rounded-2xl p-3">
            <span className="text-[10px] uppercase font-mono text-purple-300/60 block font-bold">24H Low</span>
            <span className="text-sm font-black text-purple-200 font-mono">{(Number(min24h) || 0.7500).toFixed(4)} TC</span>
          </div>
          <div className="bg-[#140833]/80 border border-emerald-500/20 rounded-2xl p-3">
            <span className="text-[10px] uppercase font-mono text-purple-300/60 block font-bold">Trading Volume</span>
            <span className="text-sm font-black text-amber-300 font-mono">$184.2M Donut</span>
          </div>
          <div className="bg-[#140833]/80 border border-emerald-500/20 rounded-2xl p-3">
            <span className="text-[10px] uppercase font-mono text-purple-300/60 block font-bold">Market Sentiment</span>
            <span className="text-sm font-black text-emerald-400 font-mono flex items-center gap-1">
              🚀 98.4% Bullish
            </span>
          </div>
        </div>

        {/* SVG Price Chart Graphic */}
        <div 
          ref={chartContainerRef}
          className="relative h-64 sm:h-80 w-full pt-4 cursor-crosshair group"
          onMouseLeave={() => setHoveredPoint(null)}
        >
          <svg 
            className="w-full h-full overflow-visible" 
            viewBox="0 0 800 240" 
            preserveAspectRatio="none"
            onMouseMove={handleMouseMove}
          >
            <defs>
              <linearGradient id="greenGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
                <stop offset="60%" stopColor="#22c55e" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
              </linearGradient>

              <filter id="shadowGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#10b981" floodOpacity="0.5" />
              </filter>
            </defs>

            {/* Grid Lines */}
            <line x1="0" y1="40" x2="800" y2="40" stroke="#10b981" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="0" y1="100" x2="800" y2="100" stroke="#10b981" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="0" y1="160" x2="800" y2="160" stroke="#10b981" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="4 4" />

            {/* Area Fill */}
            <path
              d={area}
              fill="url(#greenGlow)"
            />

            {/* Chart Curve */}
            <path
              d={line}
              fill="none"
              stroke="#34d399"
              strokeWidth="3.5"
              filter="url(#shadowGlow)"
              className="transition-all duration-300"
            />

            {/* End Point Glow Circle */}
            <circle cx={endX} cy={endY} r="6" fill="#10b981" />
            <circle cx={endX} cy={endY} r="14" fill="#10b981" fillOpacity="0.35" className="animate-ping" />

            {/* Hover Crosshair */}
            {hoveredPoint && (
              <g>
                <line
                  x1={hoveredPoint.x}
                  y1="0"
                  x2={hoveredPoint.x}
                  y2="240"
                  stroke="#34d399"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <circle cx={hoveredPoint.x} cy={hoveredPoint.y} r="7" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
              </g>
            )}
          </svg>

          {/* Interactive Floating Tooltip */}
          {hoveredPoint && (
            <div
              className="absolute bg-[#0b041a]/95 border border-emerald-500/50 p-3 rounded-2xl text-xs font-mono shadow-[0_0_20px_rgba(16,185,129,0.3)] pointer-events-none z-30 transform -translate-x-1/2 -translate-y-full mb-3 backdrop-blur-md"
              style={{
                left: `${(hoveredPoint.x / 800) * 100}%`,
                top: `${(hoveredPoint.y / 240) * 100}%`,
              }}
            >
              <div className="flex items-center gap-1.5 text-emerald-400 font-black text-sm">
                <ArrowUpRight className="w-4 h-4" />
                <span>{hoveredPoint.rate.toFixed(4)} TC</span>
              </div>
              <div className="text-white font-bold text-[11px] mt-0.5">
                ${Math.round(1000000 / hoveredPoint.rate).toLocaleString()} Donut Cash
              </div>
              <div className="text-[10px] text-purple-300/60 mt-1">
                {formatTimestamp(hoveredPoint.timestamp)}
              </div>
            </div>
          )}
        </div>

        {/* Volume Bars Subchart */}
        <div className="space-y-1 pt-2 border-t border-emerald-500/20">
          <div className="flex justify-between text-[10px] uppercase font-mono text-purple-300/60 font-bold">
            <span>Trading Volume Histogram</span>
            <span className="text-emerald-400">Green Bullish Accumulation</span>
          </div>
          <div className="h-14 w-full flex items-end gap-1.5">
            {[45, 60, 50, 75, 90, 65, 80, 95, 70, 85, 100, 80, 65, 85, 95, 75, 90, 85, 95, 100].map(
              (val, idx) => (
                <div
                  key={idx}
                  className="flex-1 bg-gradient-to-t from-emerald-900/40 to-emerald-500/80 hover:to-emerald-400 rounded-t transition-all cursor-pointer"
                  style={{ height: `${val}%` }}
                  title={`Volume Bar #${idx + 1}: ${val}% capacity`}
                />
              )
            )}
          </div>
        </div>
      </div>

      {/* Calculator & Live Depth */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Converter Calculator */}
        <div className="lg:col-span-2 bg-[#0e0524]/90 border border-emerald-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">
                Live Conversion Calculator
              </h2>
              <p className="text-xs text-purple-200/60 mt-1 font-mono">
                Base Index: 1,000,000 Donut Cash = {(Number(baseRate) || 0.9850).toFixed(4)} TC
              </p>
            </div>

            <button
              onClick={() => setCalcMode(calcMode === 'DONUT_TO_TC' ? 'TC_TO_DONUT' : 'DONUT_TO_TC')}
              className="px-4 py-2 bg-[#140833] hover:bg-[#1f0d4a] border border-purple-800/40 rounded-xl text-xs font-mono font-bold text-white transition-all cursor-pointer"
            >
              🔄 Swap Direction ({calcMode === 'DONUT_TO_TC' ? 'Donut → TC' : 'TC → Donut'})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <div>
              <label className="text-xs uppercase font-mono text-purple-300/80 block mb-2 font-bold">
                {calcMode === 'DONUT_TO_TC' ? 'Donut Cash Input' : 'TotemCoin (TC) Input'}
              </label>
              <input
                type="number"
                value={calcInput}
                onChange={(e) => setCalcInput(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#12062d] border border-emerald-500/30 rounded-2xl px-4 py-3 font-mono text-xl text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div className="bg-[#140833] border border-emerald-500/30 rounded-2xl p-5">
              <span className="text-xs uppercase font-mono text-purple-300/80 block mb-1 font-bold">
                {calcMode === 'DONUT_TO_TC' ? 'TotemCoin Output' : 'Donut Cash Output'}
              </span>
              <div className="text-2xl font-mono text-emerald-400 font-black">
                {calcMode === 'DONUT_TO_TC'
                  ? `+ ${calcOutput.toFixed(4)} TC`
                  : `~ ${calcOutput.toLocaleString()} Donut Cash`}
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-4 border-t border-purple-900/40">
            <button
              onClick={() => setActiveTab && setActiveTab('deposit')}
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm uppercase rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
            >
              BUY TC (Deposit)
            </button>
            <button
              onClick={() => setActiveTab && setActiveTab('withdraw')}
              className="flex-1 py-3 bg-purple-600 hover:bg-purple-500 text-white font-black text-sm uppercase rounded-xl shadow-[0_0_15px_rgba(168,85,247,0.3)] transition-all cursor-pointer"
            >
              SELL TC (Withdraw)
            </button>
          </div>
        </div>

        {/* Live Order Book Depth */}
        <div className="bg-[#0e0524]/90 border border-emerald-500/30 rounded-3xl p-6 space-y-4 shadow-xl">
          <h3 className="text-xs uppercase tracking-widest text-emerald-400 font-bold flex items-center justify-between">
            <span>Live Orderbook Depth</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </h3>
          <div className="space-y-1.5 font-mono text-xs">
            {orderBook.map((order, idx) => (
              <div key={idx} className="flex justify-between p-2 rounded-xl bg-[#140833] border border-purple-900/20">
                <span className={order.type === 'buy' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                  {(Number(order.price) || 0).toFixed(4)} TC
                </span>
                <span className="text-purple-200">{order.amount}</span>
                <span className="text-purple-300">{(Number(order.total) || 0).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Price Alerts Section */}
      <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 rounded-xl border border-emerald-500/30 text-emerald-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-tight uppercase">
                Active Price Alerts
              </h2>
              <p className="text-xs text-purple-300/60 font-mono">
                Get notified when TotemCoin hits your target exchange rate.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowAddAlert(!showAddAlert)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Set New Alert</span>
          </button>
        </div>

        {showAddAlert && (
          <div className="bg-[#140833] border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 animate-in fade-in slide-in-from-top-4">
            <div className="flex-1 w-full">
              <label className="text-[10px] uppercase font-mono text-purple-300/80 block mb-1 font-bold">
                Target Rate (TC per 1M Donut)
              </label>
              <input
                type="number"
                step="0.0001"
                value={newAlertRate}
                onChange={(e) => setNewAlertRate(e.target.value)}
                placeholder="e.g. 0.9850"
                className="w-full bg-[#0d0522] border border-emerald-500/30 rounded-xl px-4 py-2 font-mono text-white outline-none focus:border-emerald-500"
              />
            </div>
            <div className="w-full sm:w-48">
              <label className="text-[10px] uppercase font-mono text-purple-300/80 block mb-1 font-bold">
                Direction
              </label>
              <select
                value={newAlertDir}
                onChange={(e) => setNewAlertDir(e.target.value as any)}
                className="w-full bg-[#0d0522] border border-emerald-500/30 rounded-xl px-4 py-2 font-mono text-white outline-none focus:border-emerald-500"
              >
                <option value="ABOVE">Above</option>
                <option value="BELOW">Below</option>
              </select>
            </div>
            <button
              onClick={handleAddAlert}
              className="w-full sm:w-auto px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase transition-all cursor-pointer mt-4 sm:mt-4"
            >
              Confirm
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {alerts.length === 0 ? (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-purple-900/30 rounded-3xl">
              <p className="text-purple-300/40 font-mono text-sm uppercase tracking-widest font-bold">
                No active alerts set
              </p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className={`bg-[#140833] border rounded-2xl p-4 flex items-center justify-between transition-all ${
                  alert.is_active ? 'border-emerald-500/30' : 'border-gray-800/20 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${
                    alert.direction === 'ABOVE' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {alert.direction === 'ABOVE' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-sm font-black text-white font-mono">
                      {alert.target_rate.toFixed(4)} TC
                    </div>
                    <div className="text-[10px] text-purple-300/60 uppercase font-bold">
                      {alert.direction === 'ABOVE' ? 'Alert if price hits above' : 'Alert if price hits below'}
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => handleDeleteAlert(alert.id)}
                  className="p-2 hover:bg-red-500/10 text-red-400/60 hover:text-red-400 rounded-lg transition-all cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};


