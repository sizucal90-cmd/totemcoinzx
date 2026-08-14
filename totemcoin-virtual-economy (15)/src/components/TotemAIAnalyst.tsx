import React, { useState } from 'react';
import { AiAnalysisResult } from '../types';
import { apiFetch } from '../lib/apiClient';

export const TotemAIAnalyst: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<AiAnalysisResult>({
    summary: 'Current market momentum for TC suggests a bullish trajectory over the next 4 hours. Demand for conversion remains high following the DonutSMP season reset...',
    sentiment: 'Bullish',
    volatility: 'Medium',
    confidenceScore: 88,
    recommendedAction: 'BUY'
  });

  const fetchAiAnalysis = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/ai-analyst', {
        method: 'POST',
        body: JSON.stringify({ marketState: 'TotemCoin volume surging on DonutSMP, Enchanted Totem supply low' }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-b from-indigo-900/40 to-transparent border border-white/10 rounded-2xl p-5 flex flex-col relative overflow-hidden shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_8px_#60a5fa] animate-pulse"></div>
          <h3 className="text-xs font-bold text-blue-300 uppercase tracking-widest font-sans">
            TotemAI Analyst
          </h3>
        </div>
        <button
          onClick={fetchAiAnalysis}
          disabled={loading}
          className="text-[10px] bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 border border-blue-500/30 px-2 py-0.5 rounded flex items-center gap-1 font-mono transition-colors disabled:opacity-50"
        >
          {loading ? (
            <span className="animate-spin inline-block">↻</span>
          ) : (
            <span>⚡ Refresh AI</span>
          )}
        </button>
      </div>

      <p className="text-xs italic text-purple-200/70 leading-relaxed mb-6 font-sans">
        "{analysis.summary}"
      </p>

      <div className="space-y-4 mt-auto">
        <div>
          <div className="flex justify-between text-[10px] mb-1">
            <span className="opacity-50 uppercase tracking-widest">Sentiment</span>
            <span className={`font-bold uppercase tracking-widest ${
              analysis.sentiment === 'Bullish' ? 'text-green-400' : analysis.sentiment === 'Bearish' ? 'text-red-400' : 'text-yellow-400'
            }`}>
              {analysis.sentiment} ({analysis.confidenceScore || 88}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-700 ${
                analysis.sentiment === 'Bullish' ? 'bg-green-500' : analysis.sentiment === 'Bearish' ? 'bg-red-500' : 'bg-yellow-500'
              }`}
              style={{ width: `${analysis.confidenceScore || 88}%` }}
            ></div>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-[10px] mb-1">
            <span className="opacity-50 uppercase tracking-widest">Volatility</span>
            <span className="text-yellow-400 font-bold uppercase tracking-widest">
              {analysis.volatility}
            </span>
          </div>
          <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-yellow-500 transition-all duration-700"
              style={{ width: analysis.volatility === 'High' ? '85%' : analysis.volatility === 'Medium' ? '45%' : '20%' }}
            ></div>
          </div>
        </div>

        <div className="pt-2 border-t border-white/5 flex justify-between items-center text-[10px]">
          <span className="opacity-50">Signal:</span>
          <span className="font-bold text-purple-300 font-mono bg-purple-500/20 px-2 py-0.5 rounded border border-purple-500/30">
            RECOMMENDED: {analysis.recommendedAction || 'BUY'}
          </span>
        </div>
      </div>
    </div>
  );
};
