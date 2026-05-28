"use client";

import { useState, useMemo, useCallback } from "react";
import { SYMBOLS, TIMEFRAMES, type SymbolInfo, type TimeframeValue } from "@/lib/symbols";
import { TimeframeUploader, type TimeframeUpload } from "@/components/TimeframeUploader";
import { SignalCard } from "@/components/SignalCard";
import { IndicatorsPanel } from "@/components/IndicatorsPanel";
import { SignalHistory } from "@/components/SignalHistory";
import { TradeChart } from "@/components/TradeChart";
import { analyzeChartImage } from "@/lib/imageAnalysis";
import { generateSignal, type TradingSignal, type TimeframeInput } from "@/lib/signalEngine";

type AssetFilter = "all" | "gold" | "forex" | "crypto";

interface AnalysisProgress {
  stage: string;
  current: number;
  total: number;
}

export default function Home() {
  const [selectedSymbol, setSelectedSymbol] = useState<SymbolInfo>(SYMBOLS[0]);
  const [assetFilter, setAssetFilter] = useState<AssetFilter>("all");
  const [currentPrice, setCurrentPrice] = useState<number>(SYMBOLS[0].defaultPrice);
  const [uploads, setUploads] = useState<TimeframeUpload[]>([]);
  const [signal, setSignal] = useState<TradingSignal | null>(null);
  const [priceSource, setPriceSource] = useState<string | null>(null);
  const [priceConfidence, setPriceConfidence] = useState<number>(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState<AnalysisProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [historyKey, setHistoryKey] = useState(0);
  const [copied, setCopied] = useState(false);

  const filteredSymbols = useMemo(
    () => SYMBOLS.filter((s) => assetFilter === "all" || s.assetType === assetFilter),
    [assetFilter]
  );

  const handleSymbolChange = (sym: string) => {
    const s = SYMBOLS.find((x) => x.symbol === sym);
    if (s) {
      setSelectedSymbol(s);
      setCurrentPrice(s.defaultPrice);
    }
  };

  const runAnalysis = useCallback(async () => {
    if (uploads.length === 0) {
      setError("⚠️ الرجاء رفع صورة واحدة على الأقل قبل التحليل");
      return;
    }
    setError(null);
    setAnalyzing(true);
    setSignal(null);

    try {
      // السعر الحالي هو اللي كتبته أنت بالضبط
      const finalPrice = currentPrice;
      setPriceSource(`السعر المُستخدم: ${currentPrice}`);

      // ═══ تحليل الفريمات ═══
      const inputs: TimeframeInput[] = [];

      for (let i = 0; i < uploads.length; i++) {
        const up = uploads[i];
        setProgress({
          stage: `تحليل فريم ${TIMEFRAMES.find((t) => t.value === up.timeframe)?.label || up.timeframe}`,
          current: i + 1,
          total: uploads.length + 1,
        });
        await new Promise((r) => setTimeout(r, 300));

        const analysis = await analyzeChartImage(up.dataUrl);
        inputs.push({ timeframe: up.timeframe as TimeframeValue, analysis });
      }

      setProgress({
        stage: "🧠 نورا AI تولّد الإشارة الذكية...",
        current: uploads.length + 1,
        total: uploads.length + 1,
      });
      await new Promise((r) => setTimeout(r, 500));

      const result = generateSignal(inputs, selectedSymbol.symbol, finalPrice, selectedSymbol.assetType);
      setSignal(result);

      // Save signal to DB
      try {
        await fetch("/api/signals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            symbol: selectedSymbol.symbol,
            assetType: selectedSymbol.assetType,
            direction: result.direction,
            entryPrice: finalPrice,
            stopLoss: finalPrice * result.stopLossMultiplier,
            takeProfit1: finalPrice * result.takeProfit1Multiplier,
            takeProfit2: finalPrice * result.takeProfit2Multiplier,
            takeProfit3: finalPrice * result.takeProfit3Multiplier,
            confidence: result.confidence,
            riskReward: result.riskReward,
            timeframe: uploads.map((u) => u.timeframe).join("+"),
            strategy: result.strategy,
            reasons: result.reasons,
            indicators: result.indicators,
          }),
        });
        setHistoryKey((k) => k + 1);
      } catch (e) {
        console.error("Failed to save signal", e);
      }
    } catch (err: any) {
      setError(err?.message || "حدث خطأ أثناء التحليل");
    } finally {
      setAnalyzing(false);
      setProgress(null);
    }
  }, [uploads, selectedSymbol, currentPrice]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#0a0e1a]/80 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
                <span className="text-xl">⚡</span>
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 animate-pulse border-2 border-[#0a0e1a]" />
            </div>
            <div>
              <div className="font-black text-xl tracking-tight">
                SCALP <span className="text-amber-400">AI</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono-tech">
                Advanced Trading Intelligence v2.0
              </div>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400">النظام نشط</span>
            </div>
            <div className="text-slate-500 font-mono-tech">
              {new Date().toLocaleDateString("ar-SA")}
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-6">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-amber-500/30 mb-5">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-xs font-semibold text-amber-300">
              مدعوم بخوارزميات التعلم العميق
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black leading-tight mb-4">
            صفقات سكالب بدقة{" "}
            <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 bg-clip-text text-transparent">
              80% — 98%
            </span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed">
            ارفع صور شارتات <span className="text-amber-400 font-bold">1M · 5M · 15M · 1H</span> للذهب
            والعملات الأجنبية <span className="text-orange-400 font-bold">وبيتكوين والعملات الرقمية</span>،
            ودع الذكاء الاصطناعي يحلل كل بكسل ليعطيك صفقات احترافية مع نقاط دخول ووقف خسارة وأهداف دقيقة.
          </p>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        {/* Step 1: Symbol Selection */}
        <section className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center font-bold text-amber-400 text-sm">
              1
            </div>
            <h2 className="text-xl font-bold">اختر الأصل</h2>
          </div>

          {/* Asset type filter */}
          <div className="flex gap-2 mb-4">
            {[
              { key: "all", label: "الكل", icon: "🌐" },
              { key: "gold", label: "الذهب والمعادن", icon: "🥇" },
              { key: "forex", label: "العملات الأجنبية", icon: "💱" },
              { key: "crypto", label: "العملات الرقمية", icon: "₿" },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setAssetFilter(f.key as AssetFilter)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  assetFilter === f.key
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/30"
                    : "glass glass-hover text-slate-300"
                }`}
              >
                <span className="ml-1">{f.icon}</span>
                {f.label}
              </button>
            ))}
          </div>

          {/* Symbols grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-2">
            {filteredSymbols.map((s) => (
              <button
                key={s.symbol}
                onClick={() => handleSymbolChange(s.symbol)}
                className={`p-3 rounded-xl text-right transition-all ${
                  selectedSymbol.symbol === s.symbol
                    ? "bg-gradient-to-br from-amber-500/20 to-orange-500/10 border-2 border-amber-500/50 shadow-lg shadow-amber-500/10"
                    : "glass glass-hover border border-transparent"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">{s.icon}</span>
                  <span className="font-mono-tech font-bold text-xs">{s.symbol}</span>
                </div>
                <div className="text-[10px] text-slate-400 truncate">{s.nameAr}</div>
              </button>
            ))}
          </div>

          {/* Current price — Simple manual input */}
          <div className="mt-4 glass rounded-2xl border-2 border-amber-500/40 overflow-hidden">
            <div className="p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-2xl">
                  💰
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-sm">السعر الحالي للأصل</h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    اكتب السعر اللي ظاهر عندك في منصة التداول (MT4/MT5/TradingView)
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{selectedSymbol.icon}</span>
                <div>
                  <div className="text-xs text-slate-400">{selectedSymbol.nameAr}</div>
                  <div className="font-mono-tech font-bold text-base">{selectedSymbol.symbol}</div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    {selectedSymbol.assetType === "gold" ? "🥇 ذهب/فضة"
                      : selectedSymbol.assetType === "crypto" ? "₿ عملة رقمية"
                      : "💱 فوركس"}
                  </div>
                </div>
              </div>
              <div>
                <label className="text-xs text-amber-300 font-bold mb-1 block">
                  💵 السعر الحالي (السعر اللي رح تدخل فيه):
                </label>
                <input
                  type="number"
                  step="any"
                  value={currentPrice}
                  onChange={(e) => setCurrentPrice(parseFloat(e.target.value) || 0)}
                  className="w-full px-4 py-4 rounded-xl bg-black/50 border-2 border-amber-500/50 focus:border-amber-400 outline-none font-mono-tech font-black text-amber-300 text-3xl text-left"
                  placeholder="مثال: 4453.66"
                />
              </div>
            </div>
            <div className="px-4 pb-4">
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-[11px] text-amber-200 leading-relaxed">
                ⚠️ <strong>مهم:</strong> اكتب السعر <strong>بدقة كاملة</strong> من منصتك. 
                البرنامج يحسب لك الدخول و SL و TP بناءً عليه:
                <span className="block mt-1 text-amber-300 font-mono-tech">
                  📍 الدخول = نفس السعر • 🛡️ SL = 20 نقطة تحت/فوق • 🎯 TP = 40/80/100 نقطة
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Step 2: Upload Charts */}
        <section className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center font-bold text-amber-400 text-sm">
              2
            </div>
            <h2 className="text-xl font-bold">ارفع صور الشارتات</h2>
            <span className="text-xs text-slate-400 hidden sm:inline">
              ({uploads.length}/{TIMEFRAMES.length} فريم)
            </span>
          </div>

          <div className="glass rounded-2xl p-4 border border-white/10">
            <div className="mb-3 p-3 rounded-lg bg-blue-500/5 border border-blue-500/20 text-xs text-slate-300 leading-relaxed">
              💡 <strong className="text-blue-300">نصيحة:</strong> كلما رفعت فريمات أكثر، زادت دقة التحليل.
              الذكاء الاصطناعي يستخدم <span className="text-amber-400 font-bold">Multi-Timeframe Confluence</span>{" "}
              للتأكيد بين الاتجاهات.
            </div>
            <TimeframeUploader
              uploads={uploads}
              onUploadsChange={setUploads}
              disabled={analyzing}
            />
          </div>
        </section>

        {/* Step 3: Analyze */}
        <section className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center font-bold text-amber-400 text-sm">
              3
            </div>
            <h2 className="text-xl font-bold">تحليل وتوليد الصفقة</h2>
          </div>

          <div className="glass rounded-2xl p-6 border border-white/10">
            <button
              onClick={runAnalysis}
              disabled={analyzing || uploads.length === 0}
              className={`relative w-full py-5 rounded-2xl font-bold text-lg overflow-hidden transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed ${
                analyzing
                  ? "bg-slate-800 text-slate-300"
                  : "bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-400 hover:via-orange-400 hover:to-red-400 text-black shadow-xl shadow-amber-500/30"
              }`}
            >
              {analyzing ? (
                <div className="flex items-center justify-center gap-3">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.25" />
                    <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
                  </svg>
                  <span>جارٍ التحليل...</span>
                </div>
              ) : (
                <span>⚡ ابدأ التحليل الذكي</span>
              )}
              {analyzing && <div className="scan-line" />}
            </button>

            {progress && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2 text-xs">
                  <span className="text-slate-300">{progress.stage}</span>
                  <span className="font-mono-tech text-amber-400">
                    {progress.current}/{progress.total}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500 shimmer"
                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                {error}
              </div>
            )}
          </div>
        </section>

        {/* Results */}
        {signal && (
          <section className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                🎯
              </div>
              <h2 className="text-xl font-bold">نتيجة التحليل</h2>
              <div className="flex-1" />
              {copied && (
                <span className="text-xs text-emerald-400 font-semibold">✓ تم النسخ</span>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-4">
                <SignalCard
                  signal={signal}
                  symbol={selectedSymbol}
                  currentPrice={currentPrice}
                  onCopy={handleCopy}
                />
                {/* صورة التحليل المرسومة */}
                <TradeChart
                  signal={signal}
                  symbol={selectedSymbol}
                  currentPrice={currentPrice}
                />
              </div>
              <div className="space-y-4">
                <IndicatorsPanel signal={signal} />
              </div>
            </div>
          </section>
        )}

        {/* History */}
        <section>
          <SignalHistory key={historyKey} />
        </section>

        {/* Disclaimer */}
        <div className="mt-10 p-4 rounded-2xl glass border border-amber-500/20 text-center text-xs text-slate-400">
          ⚠️ <strong className="text-amber-400">تنبيه:</strong> التداول ينطوي على مخاطر عالية. هذه
          الإشارات تحليلية تعليمية ولا تعتبر نصيحة مالية. تداول بمسؤولية واستخدم إدارة رأس مال صحيحة
          (لا تخاطر بأكثر من 1-2% من رأس مالك في الصفقة الواحدة).
        </div>
      </main>
    </div>
  );
}
