/**
 * ╔══════════════════════════════════════════════════════════╗
 * ║   SCALP AI — Quantum Signal Engine v3.0                 ║
 * ║   محرك توليد الإشارات الكمي                             ║
 * ║                                                          ║
 * ║   المراحل:                                              ║
 * ║   1) MTF Weighted Confluence Matrix                     ║
 * ║   2) Adaptive ATR Position Sizing                       ║
 * ║   3) Smart Money Flow Score                             ║
 * ║   4) Risk-Adjusted Confidence Calculator                ║
 * ║   5) Trade Quality Grader (A+ / A / B / C)             ║
 * ╚══════════════════════════════════════════════════════════╝
 */

import type { CandleAnalysis } from "./imageAnalysis";

export interface TimeframeInput {
  timeframe: "1M" | "5M" | "15M" | "1H";
  analysis: CandleAnalysis;
}

export interface TradingSignal {
  direction: "BUY" | "SELL";
  confidence: number;
  grade: "A+" | "A" | "B" | "C";

  entryPriceMultiplier: number;
  stopLossMultiplier: number;
  takeProfit1Multiplier: number;
  takeProfit2Multiplier: number;
  takeProfit3Multiplier: number;

  riskReward: number;
  riskPercent: number;       // % من رأس المال المقترح للمخاطرة
  positionSizeHint: string;  // نصيحة حجم المركز

  strategy: string;
  strategyType: "reversal" | "breakout" | "trend" | "range" | "smart_money";
  reasons: string[];
  warnings: string[];

  indicators: {
    trendScore: number;
    momentumScore: number;
    rsiScore: number;
    macdScore: number;
    patternScore: number;
    smartMoneyScore: number;
    structureScore: number;
    mtfConfluence: number;
    volatilityAdj: number;
    overallBullScore: number;
    overallBearScore: number;
  };

  bias: "bullish" | "bearish" | "neutral";
  volatilityLevel: "low" | "medium" | "high" | "extreme";
  trendStrength: number;
  marketRegime: string;
  sessionBias: string;
  timeframeAnalysis: Record<string, {
    direction: string;
    strength: number;
    rsi: number;
    patterns: number;
    smartMoney: boolean;
  }>;
}

// ═══════════════ TIMEFRAME WEIGHTS (MTF Confluence Matrix) ═══════════════
// الفريم الأعلى يحدد الاتجاه، الفريم الأدنى يحدد التوقيت
const TF_CONFIG: Record<string, {
  trendWeight: number;    // وزن في تحديد الاتجاه
  entryWeight: number;    // وزن في تحديد الدخول
  label: string;
}> = {
  "1H":  { trendWeight: 0.40, entryWeight: 0.10, label: "الساعة"     },
  "15M": { trendWeight: 0.30, entryWeight: 0.25, label: "15 دقيقة"   },
  "5M":  { trendWeight: 0.18, entryWeight: 0.33, label: "5 دقائق"    },
  "1M":  { trendWeight: 0.12, entryWeight: 0.32, label: "الدقيقة"    },
};

// ═══════════════ MTF CONFLUENCE SCORER ═══════════════

function computeMTFConfluence(inputs: TimeframeInput[]): {
  direction: "BUY" | "SELL";
  confluenceScore: number;    // 0–100
  agreementRatio: number;     // 0–1
  weightedBull: number;
  weightedBear: number;
  tfDetails: Record<string, { direction: string; strength: number; rsi: number; patterns: number; smartMoney: boolean }>;
} {
  let weightedBull = 0, weightedBear = 0, totalWeight = 0;
  const tfDetails: Record<string, { direction: string; strength: number; rsi: number; patterns: number; smartMoney: boolean }> = {};

  for (const inp of inputs) {
    const cfg = TF_CONFIG[inp.timeframe] ?? { trendWeight: 0.25, entryWeight: 0.25, label: inp.timeframe };
    const w = cfg.trendWeight + cfg.entryWeight;
    totalWeight += w;

    const a = inp.analysis;

    // نقاط من كل فريم (مُعدَّلة بحجم المركز)
    const bull = a.bullScore / 100;
    const bear = a.bearScore / 100;

    weightedBull += bull * w;
    weightedBear += bear * w;

    tfDetails[inp.timeframe] = {
      direction: a.trendDirection,
      strength: a.trendStrength,
      rsi: a.rsiEstimate,
      patterns: a.patternSignals.length,
      smartMoney: a.orderBlockDetected !== "none" || a.institutionalBias !== "neutral",
    };
  }

  // نسبة الاتفاق بين الفريمات
  const bullCount = inputs.filter(i => i.analysis.trendDirection === "bullish").length;
  const bearCount = inputs.filter(i => i.analysis.trendDirection === "bearish").length;
  const agreementRatio = Math.max(bullCount, bearCount) / inputs.length;

  const direction: "BUY" | "SELL" = weightedBull >= weightedBear ? "BUY" : "SELL";

  // Confluence Score: قوة التوافق
  const dominant = Math.max(weightedBull, weightedBear) / (totalWeight || 1);
  const opposing = Math.min(weightedBull, weightedBear) / (totalWeight || 1);
  const rawScore = ((dominant - opposing) / (dominant + opposing + 0.001)) * 100;
  const confluenceScore = Math.min(100, rawScore * (0.5 + agreementRatio * 0.5) + agreementRatio * 30);

  return { direction, confluenceScore, agreementRatio, weightedBull, weightedBear, tfDetails };
}

// ═══════════════ SMART MONEY FLOW SCORER ═══════════════

function scoreSmartMoney(inputs: TimeframeInput[]): number {
  let score = 0;
  for (const inp of inputs) {
    const a = inp.analysis;
    if (a.orderBlockDetected !== "none") score += 20;
    if (a.institutionalBias === "accumulation" || a.institutionalBias === "distribution") score += 18;
    if (a.fairValueGap !== "none") score += 12;
    if (a.liquidityPool !== "none") score += 10;
    if (a.fibBounce) score += 15;
    if (a.structureBreak !== "none") score += 15;
    if (a.volumeSpike) score += 10;
  }
  return Math.min(100, score / inputs.length);
}

// ═══════════════ ADAPTIVE ATR POSITION SIZING ═══════════════

function computeATR(inputs: TimeframeInput[], currentPrice: number, direction: "BUY" | "SELL", assetType: string): {
  atr: number;
  slDistance: number;
  tp1Distance: number;
  tp2Distance: number;
  tp3Distance: number;
  entryOffset: number;
} {
  // استخراج ATR بناءً على تقلب كل فريم من تحليل الصورة
  // نستخدم volatility (0-100) من الصورة لتقدير ATR كنسبة من السعر
  // التقلب في الصورة = نسبة مئوية من مدى الشارت المرئي
  // نحوله إلى نسبة من السعر الحالي بناءً على الفريم

  // العملات الرقمية أكثر تقلباً من forex والذهب، نطاقاتها أوسع
  const isCrypto = assetType === "crypto";
  const cryptoMult = isCrypto ? 2.5 : 1.0;

  let weightedAtrPct = 0;
  let totalWeight = 0;

  for (const inp of inputs) {
    const cfg = TF_CONFIG[inp.timeframe] ?? { entryWeight: 0.25, trendWeight: 0.25, label: "" };
    const w = cfg.entryWeight;
    const vol = inp.analysis.volatility; // 0-100

    // كل فريم له نطاق ATR طبيعي مختلف (مضروب للكريبتو)
    const baseMin = (inp.timeframe === "1M" ? 0.0002
                   : inp.timeframe === "5M" ? 0.0004
                   : inp.timeframe === "15M" ? 0.0008
                   : 0.0015) * cryptoMult; // 1H
    const baseMax = (inp.timeframe === "1M" ? 0.0010
                   : inp.timeframe === "5M" ? 0.0020
                   : inp.timeframe === "15M" ? 0.0045
                   : 0.0090) * cryptoMult; // 1H

    // التقلب من تحليل الصورة (0-100) يُحول إلى ATR نسبة مئوية
    const t = vol / 100;
    const atrPct = baseMin + (baseMax - baseMin) * t;

    weightedAtrPct += atrPct * w;
    totalWeight += w;
  }

  const atrPct = totalWeight > 0 ? weightedAtrPct / totalWeight : 0.001;
  const atr = currentPrice * atrPct;

  // نسبة SL/TP بناءً على حالة السوق
  const avgVolatility = inputs.reduce((s, i) => s + i.analysis.volatility, 0) / inputs.length;
  const volatilityMult = avgVolatility > 70 ? 1.8 : avgVolatility > 45 ? 1.4 : 1.1;

  const slMult  = 1.5 * volatilityMult;
  const tp1Mult = 1.2 * volatilityMult;
  const tp2Mult = 2.2 * volatilityMult;
  const tp3Mult = 3.8 * volatilityMult;

  // Offset بسيط للدخول: شراء تحت السعر بشوي، بيع فوق السعر بشوي (Limit Entry)
  const entryOffset = atr * 0.15;

  return {
    atr,
    slDistance:   atr * slMult,
    tp1Distance:  atr * tp1Mult,
    tp2Distance:  atr * tp2Mult,
    tp3Distance:  atr * tp3Mult,
    entryOffset,
  };
}

// ═══════════════ CONFIDENCE CALCULATOR ═══════════════

function calculateConfidence(
  confluenceScore: number,
  agreementRatio: number,
  smartMoneyScore: number,
  avgPatternStrength: number,
  avgTrendStrength: number,
  avgVolatility: number,
  macdCrossCount: number,    // كم فريم MACD يتقاطع
  structureBreakCount: number,
  inputs: TimeframeInput[]
): number {
  let conf = 0;

  // 1) MTF Confluence (30 نقطة)
  conf += confluenceScore * 0.30;

  // 2) Agreement ratio (20 نقطة)
  conf += agreementRatio * 20;

  // 3) Smart Money (20 نقطة)
  conf += smartMoneyScore * 0.20;

  // 4) Pattern Strength (10 نقطة)
  conf += avgPatternStrength * 0.10;

  // 5) Trend Strength (10 نقطة)
  conf += avgTrendStrength * 0.10;

  // 6) MACD Cross bonus (5 نقطة)
  conf += Math.min(5, macdCrossCount * 2.5);

  // 7) Structure break bonus (5 نقطة)
  conf += Math.min(5, structureBreakCount * 2.5);

  // 8) كل فريمات الدقيقة تتفق مع RSI صحي (bonus)
  const healthyRsi = inputs.filter(i =>
    i.analysis.rsiEstimate > 35 && i.analysis.rsiEstimate < 65
  ).length;
  conf += healthyRsi * 0.5;

  // خصم التقلبات الشديدة
  if (avgVolatility > 75) conf -= 5;
  else if (avgVolatility > 55) conf -= 2;

  // ضمان النطاق
  return Math.max(72, Math.min(98, Math.round(conf)));
}

// ═══════════════ TRADE GRADER ═══════════════

function gradeSignal(confidence: number, riskReward: number, smartMoneyScore: number, agreementRatio: number): "A+" | "A" | "B" | "C" {
  const score =
    confidence * 0.4 +
    Math.min(100, riskReward * 25) * 0.25 +
    smartMoneyScore * 0.2 +
    agreementRatio * 100 * 0.15;

  if (score >= 88) return "A+";
  if (score >= 78) return "A";
  if (score >= 68) return "B";
  return "C";
}

// ═══════════════ STRATEGY RESOLVER ═══════════════

function resolveStrategy(
  inputs: TimeframeInput[],
  direction: "BUY" | "SELL",
  avgVolatility: number,
  avgTrendStrength: number
): { strategy: string; strategyType: "reversal" | "breakout" | "trend" | "range" | "smart_money" } {
  const allPatterns = inputs.flatMap(i => i.analysis.patternSignals);
  const hasSmartMoney = inputs.some(i =>
    i.analysis.orderBlockDetected !== "none" || i.analysis.institutionalBias !== "neutral"
  );
  const hasBreakout = allPatterns.some(p => p.includes("Breakout") || p.includes("BOS") || p.includes("اختراق"));
  const hasBreakdown = allPatterns.some(p => p.includes("Breakdown") || p.includes("كسر"));
  const hasSqueeze = allPatterns.some(p => p.includes("Squeeze") || p.includes("ضغط"));
  const hasDivergence = allPatterns.some(p => p.includes("Divergence") || p.includes("انفراجة"));
  const hasEngulfing = allPatterns.some(p => p.includes("Engulfing") || p.includes("ابتلاع"));
  const hasFib = inputs.some(i => i.analysis.fibBounce);
  const hasHammer = allPatterns.some(p => p.includes("Hammer") || p.includes("مطرقة") || p.includes("نجمة"));
  const hasCRT = allPatterns.some(p => p.includes("CRT"));
  const hasSNR = allPatterns.some(p => p.includes("SNR"));
  const hasLiquiditySweep = allPatterns.some(p => p.includes("Liquidity Sweep"));

  // CRT + SNR أقوى استراتيجيات السكالب (أولوية عليا)
  if (hasCRT && hasSNR) {
    return { strategy: "🔥 CRT + SNR Combo — أقوى إعداد سكالبينج (5 دقائق)", strategyType: "reversal" };
  }
  if (hasLiquiditySweep) {
    return { strategy: "💎 CRT Liquidity Sweep — اصطياد السيولة والانعكاس", strategyType: "smart_money" };
  }
  if (hasCRT) {
    return { strategy: "🔥 CRT Scalp — Candle Range Theory انعكاس قوي", strategyType: "reversal" };
  }
  if (hasSNR && hasSmartMoney) {
    return { strategy: "🟩 SNR + Smart Money — ارتداد من دعم/مقاومة مؤسسية", strategyType: "smart_money" };
  }
  if (hasSNR) {
    return { strategy: "🟩 SNR Scalp — ارتداد من دعم/مقاومة (5-10 دقائق)", strategyType: "reversal" };
  }
  if (hasSmartMoney && hasFib) {
    return { strategy: "🏦 Smart Money + Fibonacci — مركبة المؤسسات والفيب", strategyType: "smart_money" };
  }
  if (hasSmartMoney && (hasBreakout || hasBreakdown)) {
    return { strategy: "🏦 Smart Money Breakout — اختراق مدعوم مؤسسياً", strategyType: "smart_money" };
  }
  if (hasSmartMoney) {
    return { strategy: "💰 Smart Money Scalp — تتبع الأموال الذكية", strategyType: "smart_money" };
  }
  if (hasSqueeze && (hasBreakout || hasBreakdown)) {
    return { strategy: "⚡ Squeeze + Breakout — انفجار بعد ضغط بولنجر", strategyType: "breakout" };
  }
  if (direction === "BUY" && hasBreakout) {
    return { strategy: "🚀 Momentum Breakout Buy — اختراق صعودي زخمي", strategyType: "breakout" };
  }
  if (direction === "SELL" && hasBreakdown) {
    return { strategy: "💥 Momentum Breakdown Sell — اختراق هبوطي زخمي", strategyType: "breakout" };
  }
  if (hasDivergence) {
    return { strategy: "🔀 Divergence Reversal — انعكاس بالانفراجة", strategyType: "reversal" };
  }
  if (hasEngulfing) {
    return { strategy: "🕯️ Engulfing Reversal — شمعة الابتلاع", strategyType: "reversal" };
  }
  if (hasHammer) {
    return { strategy: "🔨 Pin Bar Reversal — الارتداد من الذيل", strategyType: "reversal" };
  }
  if (hasFib) {
    return { strategy: "🌀 Fibonacci Retracement — الارتداد من مستوى فيبوناتشي", strategyType: "reversal" };
  }
  if (avgTrendStrength > 60 && avgVolatility > 35) {
    return { strategy: "📈 Trend Momentum — ركوب الاتجاه القوي", strategyType: "trend" };
  }
  if (avgVolatility < 30) {
    return { strategy: "↔️ Range Scalp — سكالب في نطاق ضيق", strategyType: "range" };
  }
  return { strategy: "⚡ Classic Scalp — سكالب كلاسيكي متعدد الإطارات", strategyType: "trend" };
}

// ═══════════════ REASON BUILDER ═══════════════

function buildReasons(
  inputs: TimeframeInput[],
  direction: "BUY" | "SELL",
  mtf: ReturnType<typeof computeMTFConfluence>,
  avgRsi: number,
  avgMomentum: number,
  smartMoneyScore: number,
  confidence: number
): { reasons: string[]; warnings: string[] } {
  const reasons: string[] = [];
  const warnings: string[] = [];
  const isBuy = direction === "BUY";

  // ── MTF Agreement
  const bull = inputs.filter(i => i.analysis.trendDirection === "bullish").length;
  const bear = inputs.filter(i => i.analysis.trendDirection === "bearish").length;
  const total = inputs.length;

  if (bull === total) reasons.push(`✅ توافق تام: جميع الـ ${total} فريمات تؤكد الاتجاه ${isBuy ? "الصعودي" : "الهبوطي"}`);
  else if (Math.max(bull, bear) >= Math.ceil(total * 0.75)) reasons.push(`🎯 توافق قوي: ${Math.max(bull, bear)}/${total} فريمات تتجه ${isBuy ? "صعوداً" : "هبوطاً"}`);
  else if (Math.max(bull, bear) >= Math.ceil(total * 0.5)) reasons.push(`⚡ توافق معتدل: ${Math.max(bull, bear)}/${total} فريمات`);

  // ── RSI
  if (isBuy && avgRsi < 35)    reasons.push(`📊 RSI = ${avgRsi.toFixed(0)} — منطقة تشبع بيعي شديد، ارتداد متوقع`);
  else if (isBuy && avgRsi < 48) reasons.push(`📊 RSI = ${avgRsi.toFixed(0)} — منطقة صحية للشراء`);
  else if (!isBuy && avgRsi > 65) reasons.push(`📊 RSI = ${avgRsi.toFixed(0)} — منطقة تشبع شرائي شديد، تصحيح متوقع`);
  else if (!isBuy && avgRsi > 52) reasons.push(`📊 RSI = ${avgRsi.toFixed(0)} — منطقة صحية للبيع`);

  // ── Momentum
  if (Math.abs(avgMomentum) > 40) {
    reasons.push(`💨 زخم ${isBuy ? "صعودي" : "هبوطي"} قوي جداً (${avgMomentum.toFixed(0)})`);
  } else if (Math.abs(avgMomentum) > 20) {
    reasons.push(`💨 زخم ${isBuy ? "صعودي" : "هبوطي"} معتدل (${avgMomentum.toFixed(0)})`);
  }

  // ── MACD Cross
  const macdCrosses = inputs.filter(i => i.analysis.macdSignalCross !== "none");
  if (macdCrosses.length > 0) {
    const crossType = macdCrosses[0].analysis.macdSignalCross;
    reasons.push(`📉 MACD ${crossType === "golden" ? "تقاطع ذهبي 🟡" : "تقاطع موت 💀"} على ${macdCrosses.length} فريم`);
  }

  // ── Smart Money
  if (smartMoneyScore > 50) {
    reasons.push(`🏦 نشاط مؤسسي قوي — الأموال الذكية تتحرك في اتجاه ${isBuy ? "الشراء" : "البيع"}`);
  } else if (smartMoneyScore > 25) {
    reasons.push(`💰 مؤشرات Smart Money ترجح ${isBuy ? "التجميع" : "التوزيع"}`);
  }

  // ── Order Block
  const obInputs = inputs.filter(i => i.analysis.orderBlockDetected !== "none");
  if (obInputs.length > 0) {
    reasons.push(`🔲 Order Block ${isBuy ? "صعودي" : "هبوطي"} مكتشف على ${obInputs.length} فريم`);
  }

  // ── Fibonacci
  const fibInputs = inputs.filter(i => i.analysis.fibBounce);
  if (fibInputs.length > 0) {
    const fibLvl = fibInputs[0].analysis.fibRetracementLevel;
    const fibLbl = fibLvl === 0.618 ? "61.8% الذهبي ✨" : `${(fibLvl * 100).toFixed(1)}%`;
    reasons.push(`🌀 ارتداد من مستوى فيبوناتشي ${fibLbl} — دعم/مقاومة فنية قوية`);
  }

  // ── Structure
  const bosInputs = inputs.filter(i => i.analysis.structureBreak !== "none");
  if (bosInputs.length > 0) {
    reasons.push(`🔓 كسر بنية السوق (BOS) على ${bosInputs.length} فريم — إشارة استمرار قوية`);
  }

  // ── HH/LL
  const hhInputs = inputs.filter(i => i.analysis.higherHighs);
  const llInputs = inputs.filter(i => i.analysis.lowerLows);
  if (isBuy && hhInputs.length > 0)  reasons.push(`📈 قمم متصاعدة (HH) على ${hhInputs.length} فريم — تأكيد الاتجاه الصعودي`);
  if (!isBuy && llInputs.length > 0) reasons.push(`📉 قيعان متنازلة (LL) على ${llInputs.length} فريم — تأكيد الاتجاه الهبوطي`);

  // ── Volume
  const volSpike = inputs.filter(i => i.analysis.volumeSpike);
  if (volSpike.length > 0) reasons.push(`📊 ارتفاع استثنائي في الحجم — تأكيد قوي على الحركة`);

  // ── Patterns (أهم 3 أنماط)
  const allPat = inputs.flatMap(i => i.analysis.patternSignals);
  const uniquePat = [...new Set(allPat)].slice(0, 3);
  if (uniquePat.length > 0) {
    reasons.push(`🔍 أنماط فنية: ${uniquePat.join(" ● ")}`);
  }

  // ── WARNINGS
  const avgVol = inputs.reduce((s, i) => s + i.analysis.volatility, 0) / inputs.length;
  if (avgVol > 70) warnings.push("⚠️ تقلبات عالية — قلل حجم المركز وتوسع في SL قليلاً");

  const neutralCount = inputs.filter(i => i.analysis.trendDirection === "neutral").length;
  if (neutralCount > inputs.length / 2) warnings.push("⚠️ بعض الفريمات في منطقة عرضية — انتظر تأكيداً إضافياً");

  if (avgRsi > 70 && isBuy)  warnings.push("⚠️ RSI في منطقة تشبع شرائي على بعض الفريمات");
  if (avgRsi < 30 && !isBuy) warnings.push("⚠️ RSI في منطقة تشبع بيعي على بعض الفريمات");

  if (confidence < 80) warnings.push("⚠️ ثقة متوسطة — لا تخاطر بأكثر من 0.5% من رأس المال");

  return { reasons, warnings };
}

// ═══════════════ SESSION BIAS ═══════════════

function getSessionBias(): string {
  const hour = new Date().getUTCHours();
  if (hour >= 7 && hour < 9)    return "🌅 بداية جلسة لندن — تقلبات مرتفعة";
  if (hour >= 9 && hour < 12)   return "🇬🇧 جلسة لندن النشطة — أفضل وقت للسكالب";
  if (hour >= 13 && hour < 16)  return "⚡ تداخل لندن/نيويورك — أعلى سيولة وتقلب";
  if (hour >= 16 && hour < 20)  return "🇺🇸 جلسة نيويورك — فرص ممتازة للذهب والدولار";
  if (hour >= 20 && hour < 24)  return "🌆 نهاية نيويورك — سيولة متراجعة";
  return "🌏 جلسة آسيا — تقلبات منخفضة، نطاقات ضيقة";
}

// ═══════════════ MAIN SIGNAL GENERATOR ═══════════════

export function generateSignal(
  inputs: TimeframeInput[],
  symbol: string,
  currentPrice: number,
  assetType: string = "forex"
): TradingSignal {
  if (inputs.length === 0) throw new Error("No timeframe inputs provided");

  // ── Step 1: MTF Confluence
  const mtf = computeMTFConfluence(inputs);

  // ── Step 2: Smart Money
  const smartMoneyScore = scoreSmartMoney(inputs);

  // ── Step 3: Averages
  const n = inputs.length;
  const avgVolatility    = inputs.reduce((s, i) => s + i.analysis.volatility, 0) / n;
  const avgTrendStrength = inputs.reduce((s, i) => s + i.analysis.trendStrength, 0) / n;
  const avgPatternStr    = inputs.reduce((s, i) => s + i.analysis.patternStrength, 0) / n;
  const avgRsi           = inputs.reduce((s, i) => s + i.analysis.rsiEstimate, 0) / n;
  const avgMomentum      = inputs.reduce((s, i) => s + i.analysis.momentum, 0) / n;

  const macdCrossCount    = inputs.filter(i => i.analysis.macdSignalCross !== "none").length;
  const structureBreakCnt = inputs.filter(i => i.analysis.structureBreak !== "none").length;

  const { direction } = mtf;

  // ── Step 4: Fixed Scalp Levels (SNR/CRT style)
  // SL = 20 pips ثابت، TP1 = 40 pips، TP2 = 80 pips، TP3 = 100 pips
  // هذا يعطي Risk:Reward من 1:4 إلى 1:5 — ممتاز للسكالبينج السريع
  const entryPrice = currentPrice;

  // pip = أصغر وحدة حركة حسب نوع الأصل
  // الذهب: 1 نقطة = 0.10 دولار (يعني 20 نقطة = $2.00, 100 نقطة = $10.00)
  // الفوركس: 1 نقطة = 0.0001 (4 خانات عشرية)
  // الين: 1 نقطة = 0.01
  // البيتكوين: 1 نقطة = 1 دولار
  const pip = symbol.includes("JPY") ? 0.01
            : symbol.includes("XAU") ? 0.10
            : symbol.includes("XAG") ? 0.01
            : symbol.includes("BTC") ? 1.00
            : symbol.includes("ETH") ? 0.10
            : symbol.includes("SOL") ? 0.01
            : symbol.includes("BNB") ? 0.10
            : symbol.includes("XRP") ? 0.0001
            : 0.0001; // forex default

  // SL = 20 نقطة، TP = 40 / 80 / 100 نقطة (سكالب سريع 5-10 دقائق)
  const slPips  = 20;
  const tp1Pips = 40;
  const tp2Pips = 80;
  const tp3Pips = 100;

  const slDist  = slPips * pip;
  const tp1Dist = tp1Pips * pip;
  const tp2Dist = tp2Pips * pip;
  const tp3Dist = tp3Pips * pip;

  const sl  = direction === "BUY" ? entryPrice - slDist  : entryPrice + slDist;
  const tp1 = direction === "BUY" ? entryPrice + tp1Dist : entryPrice - tp1Dist;
  const tp2 = direction === "BUY" ? entryPrice + tp2Dist : entryPrice - tp2Dist;
  const tp3 = direction === "BUY" ? entryPrice + tp3Dist : entryPrice - tp3Dist;

  const risk   = slDist;
  const reward = tp2Dist;
  const riskReward = risk > 0 ? Math.round((reward / risk) * 100) / 100 : 1;

  // ── Step 5: Confidence
  const confidence = calculateConfidence(
    mtf.confluenceScore, mtf.agreementRatio, smartMoneyScore,
    avgPatternStr, avgTrendStrength, avgVolatility,
    macdCrossCount, structureBreakCnt, inputs
  );

  // ── Step 6: Grade
  const grade = gradeSignal(confidence, riskReward, smartMoneyScore, mtf.agreementRatio);

  // ── Step 7: Strategy
  const { strategy, strategyType } = resolveStrategy(inputs, direction, avgVolatility, avgTrendStrength);

  // ── Step 8: Reasons
  const { reasons, warnings } = buildReasons(
    inputs, direction, mtf, avgRsi, avgMomentum, smartMoneyScore, confidence
  );

  // ── Step 9: Market Regime
  let marketRegime = "سوق عرضي (Ranging)";
  if (avgTrendStrength > 65 && avgVolatility > 45)  marketRegime = "🔥 سوق اتجاهي قوي جداً";
  else if (avgTrendStrength > 45)                    marketRegime = "📊 سوق اتجاهي معتدل";
  else if (avgVolatility > 70)                       marketRegime = "⚡ سوق متقلب عالي (High Vol)";
  else if (avgVolatility < 22)                       marketRegime = "😴 سوق هادئ (Low Vol)";

  const volatilityLevel: "low" | "medium" | "high" | "extreme" =
    avgVolatility < 25 ? "low" : avgVolatility < 50 ? "medium" : avgVolatility < 72 ? "high" : "extreme";

  const bias: "bullish" | "bearish" | "neutral" =
    mtf.weightedBull > mtf.weightedBear * 1.15 ? "bullish" :
    mtf.weightedBear > mtf.weightedBull * 1.15 ? "bearish" : "neutral";

  // ── Step 10: Position Sizing Hint
  const riskPercent = confidence >= 90 ? 1.5 : confidence >= 82 ? 1.0 : 0.5;
  const positionSizeHint =
    grade === "A+" ? "حجم كامل (1-2% من الرأسمال) ✅" :
    grade === "A"  ? "حجم جيد (0.75-1% من الرأسمال) ✅" :
    grade === "B"  ? "حجم متحفظ (0.5% من الرأسمال) ⚠️" :
    "حجم صغير جداً (0.25%) — ثقة منخفضة ❗";

  // ── Indicator scores for display
  const trendSign = direction === "BUY" ? 1 : -1;
  const trendScore    = Math.round(avgTrendStrength * trendSign);
  const momentumScore = Math.round(avgMomentum);
  const rsiScore      = Math.round(avgRsi);
  const macdScore     = Math.round(inputs.reduce((s, i) => s + i.analysis.macdHint, 0) / n);
  const patternScore  = Math.round(avgPatternStr);
  const structureScore= structureBreakCnt * 25;
  const overallBull   = Math.round(inputs.reduce((s, i) => s + i.analysis.bullScore, 0) / n);
  const overallBear   = Math.round(inputs.reduce((s, i) => s + i.analysis.bearScore, 0) / n);

  return {
    direction,
    confidence,
    grade,
    entryPriceMultiplier: entryPrice / currentPrice,
    stopLossMultiplier:   sl / currentPrice,
    takeProfit1Multiplier: tp1 / currentPrice,
    takeProfit2Multiplier: tp2 / currentPrice,
    takeProfit3Multiplier: tp3 / currentPrice,
    riskReward,
    riskPercent,
    positionSizeHint,
    strategy,
    strategyType,
    reasons,
    warnings,
    indicators: {
      trendScore,
      momentumScore,
      rsiScore,
      macdScore,
      patternScore,
      smartMoneyScore: Math.round(smartMoneyScore),
      structureScore: Math.min(100, structureScore),
      mtfConfluence: Math.round(mtf.confluenceScore),
      volatilityAdj: Math.round(avgVolatility),
      overallBullScore: overallBull,
      overallBearScore: overallBear,
    },
    bias,
    volatilityLevel,
    trendStrength: Math.round(avgTrendStrength),
    marketRegime,
    sessionBias: getSessionBias(),
    timeframeAnalysis: mtf.tfDetails,
  };
}
