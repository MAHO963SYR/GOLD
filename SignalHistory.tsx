"use client";

import { useEffect, useState } from "react";

interface Signal {
  id: number;
  symbol: string;
  direction: string;
  confidence: number;
  strategy: string;
  createdAt: string;
  entryPrice: number;
  riskReward: number;
}

export function SignalHistory() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSignals = async () => {
    try {
      const res = await fetch("/api/signals?limit=10");
      const data = await res.json();
      if (data.ok) setSignals(data.signals);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSignals();
  }, []);

  if (loading) {
    return (
      <div className="glass rounded-2xl p-6 border border-white/10">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center animate-pulse" />
          <div className="h-5 w-32 bg-slate-700 rounded animate-pulse" />
        </div>
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-14 bg-slate-800/50 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (signals.length === 0) {
    return (
      <div className="glass rounded-2xl p-6 border border-white/10">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
            📜
          </div>
          <h3 className="font-bold text-lg">سجل الصفقات</h3>
        </div>
        <div className="text-center py-8 text-slate-500">
          <div className="text-4xl mb-2">📭</div>
          <div className="text-sm">لا توجد صفقات بعد. ابدأ بتحليل أول شارت!</div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass rounded-2xl p-5 border border-white/10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
            📜
          </div>
          <h3 className="font-bold text-lg">سجل الصفقات</h3>
        </div>
        <span className="text-xs text-slate-500">{signals.length} صفقة</span>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {signals.map((s) => {
          const isBuy = s.direction === "BUY";
          return (
            <div
              key={s.id}
              className="p-3 rounded-xl bg-black/30 border border-white/5 hover:border-amber-500/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tech font-bold text-sm">{s.symbol}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      isBuy
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-rose-500/20 text-rose-400"
                    }`}
                  >
                    {isBuy ? "BUY" : "SELL"}
                  </span>
                </div>
                <span className="font-mono-tech text-xs font-bold text-amber-400">{s.confidence}%</span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span className="truncate max-w-[60%]">{s.strategy}</span>
                <span>{new Date(s.createdAt).toLocaleString("ar-SA")}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
