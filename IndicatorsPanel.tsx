"use client";

import type { TradingSignal } from "@/lib/signalEngine";

interface Props {
  signal: TradingSignal;
}

function GaugeBar({
  label, value, min = 0, max = 100, color = "amber", unit = ""
}: {
  label: string; value: number; min?: number; max?: number; color?: string; unit?: string;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const isCentered = min < 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] text-slate-400">{label}</span>
        <span className={`text-[11px] font-mono-tech font-bold text-${color}-400`}>
          {value > 0 && min < 0 ? "+" : ""}{value}{unit}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-black/50 overflow-hidden">
        {isCentered ? (
          <>
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/10 z-10" />
            {value >= 0 ? (
              <div
                className={`absolute top-0 bottom-0 bg-${color}-500`}
                style={{ left: "50%", width: `${(pct - 50) * 2}%` }}
              />
            ) : (
              <div
                className={`absolute top-0 bottom-0 bg-${color}-500`}
                style={{ right: "50%", width: `${(50 - pct) * 2}%` }}
              />
            )}
          </>
        ) : (
          <div
            className={`absolute inset-y-0 left-0 bg-gradient-to-r from-${color}-600 to-${color}-400 transition-all duration-700`}
            style={{ width: `${pct}%` }}
          />
        )}
      </div>
    </div>
  );
}

function ScoreRing({ bull, bear }: { bull: number; bear: number }) {
  const r = 28, circ = 2 * Math.PI * r;
  const bullDash = circ * (bull / 100);
  const bearDash = circ * (bear / 100);
  const gap = 4;

  return (
    <div className="flex items-center justify-center gap-4">
      <div className="relative">
        <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
          <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="7" />
          <circle cx="36" cy="36" r={r} fill="none" stroke="#22c55e" strokeWidth="7"
            strokeLinecap="round" strokeDasharray={`${bullDash - gap} ${circ - bullDash + gap}`} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-emerald-400 font-mono-tech font-black text-base">{bull}</div>
          <div className="text-[8px] text-slate-500">BUY</div>
        </div>
      </div>
      <div className="text-center">
        <div className="text-xs text-slate-400">vs</div>
      </div>
      <div className="relative">
        <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
          <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="7" />
          <circle cx="36" cy="36" r={r} fill="none" stroke="#ef4444" strokeWidth="7"
            strokeLinecap="round" strokeDasharray={`${bearDash - gap} ${circ - bearDash + gap}`} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-rose-400 font-mono-tech font-black text-base">{bear}</div>
          <div className="text-[8px] text-slate-500">SELL</div>
        </div>
      </div>
    </div>
  );
}

export function IndicatorsPanel({ signal }: Props) {
  const ind = signal.indicators;

  return (
    <div className="space-y-4">

      {/* ── BUY vs SELL Scores ── */}
      <div className="glass rounded-2xl p-5 border border-white/10">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center">⚔️</div>
          <h3 className="font-bold">BUY vs SELL Score</h3>
        </div>
        <ScoreRing bull={ind.overallBullScore} bear={ind.overallBearScore} />
        <div className="mt-3 text-center text-[10px] text-slate-500">
          النقاط الكلية المرجحة من 7 طبقات تحليل
        </div>
      </div>

      {/* ── Technical Indicators ── */}
      <div className="glass rounded-2xl p-5 border border-white/10">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center">📊</div>
          <h3 className="font-bold">المؤشرات الفنية</h3>
        </div>
        <div className="space-y-3">
          <GaugeBar label="Trend Score"     value={ind.trendScore}    min={-100} max={100} color="blue"   />
          <GaugeBar label="Momentum"        value={ind.momentumScore} min={-100} max={100} color="purple" />
          <GaugeBar label="RSI Estimate"    value={ind.rsiScore}      min={0}    max={100} color="amber"  unit="" />
          <GaugeBar label="MACD"            value={ind.macdScore}     min={-100} max={100} color="cyan"   />
          <GaugeBar label="Pattern Strength" value={ind.patternScore} min={0}    max={100} color="emerald" />
        </div>
      </div>

      {/* ── Advanced Scores ── */}
      <div className="glass rounded-2xl p-5 border border-white/10">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">🏦</div>
          <h3 className="font-bold">تحليل متقدم</h3>
        </div>
        <div className="space-y-3">
          <GaugeBar label="Smart Money Score"  value={ind.smartMoneyScore} min={0} max={100} color="amber"   />
          <GaugeBar label="Market Structure"   value={ind.structureScore}  min={0} max={100} color="rose"    />
          <GaugeBar label="MTF Confluence"     value={ind.mtfConfluence}   min={0} max={100} color="emerald" />
          <GaugeBar label="Volatility"         value={ind.volatilityAdj}   min={0} max={100} color="orange"  />
        </div>
      </div>

      {/* ── Per Timeframe ── */}
      {Object.keys(signal.timeframeAnalysis).length > 0 && (
        <div className="glass rounded-2xl p-5 border border-white/10">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center">🔬</div>
            <h3 className="font-bold">تفصيل الفريمات</h3>
          </div>
          <div className="space-y-2">
            {Object.entries(signal.timeframeAnalysis).map(([tf, d]) => {
              const dColor = d.direction === "bullish"
                ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/25"
                : d.direction === "bearish"
                ? "text-rose-400 bg-rose-500/10 border-rose-500/25"
                : "text-slate-400 bg-slate-500/10 border-slate-500/25";
              return (
                <div key={tf} className="p-3 rounded-xl bg-black/30 border border-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono-tech font-bold text-sm text-amber-400">{tf}</span>
                    <div className="flex items-center gap-2">
                      {d.smartMoney && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          🏦 SM
                        </span>
                      )}
                      <span className={`text-[10px] px-2 py-0.5 rounded border font-bold ${dColor}`}>
                        {d.direction === "bullish" ? "▲ صعود" : d.direction === "bearish" ? "▼ هبوط" : "↔ عرضي"}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    <div className="p-1.5 rounded-lg bg-black/40 text-center">
                      <div className="text-slate-500">قوة</div>
                      <div className="font-mono-tech font-bold text-blue-400">{d.strength}</div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/40 text-center">
                      <div className="text-slate-500">RSI</div>
                      <div className={`font-mono-tech font-bold ${
                        d.rsi < 35 ? "text-emerald-400" : d.rsi > 65 ? "text-rose-400" : "text-amber-400"
                      }`}>{d.rsi}</div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/40 text-center">
                      <div className="text-slate-500">أنماط</div>
                      <div className="font-mono-tech font-bold text-purple-400">{d.patterns}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
