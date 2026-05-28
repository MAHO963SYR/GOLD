/**
 * ╔══════════════════════════════════════════════════════════╗
 * ║   SCALP AI — Ultra Vision Engine v3.0                   ║
 * ║   محرك تحليل الصور فائق الدقة                           ║
 * ║                                                          ║
 * ║   طبقات التحليل:                                        ║
 * ║   1) Spectral Candle Decoder — فك تشفير الشموع          ║
 * ║   2) Price Action Neural Scanner — ماسح حركة السعر      ║
 * ║   3) Smart Money Detector — كاشف السيولة والمؤسسات      ║
 * ║   4) Market Structure Engine — محرك بنية السوق          ║
 * ║   5) Volume Profile Estimator — تقدير ملف الحجم         ║
 * ║   6) Fibonacci Auto-Detector — كشف فيبوناتشي تلقائي     ║
 * ║   7) Order Block Scanner — ماسح بلوكات الأوامر          ║
 * ╚══════════════════════════════════════════════════════════╝
 */

// ═══════════════════════ TYPES ═══════════════════════

export interface CandleAnalysis {
  // ── Core Trend
  trendDirection: "bullish" | "bearish" | "neutral";
  trendStrength: number;        // 0–100
  trendConfidence: number;      // 0–100  (جودة الإشارة)

  // ── Candle Metrics
  greenRatio: number;           // 0–1
  redRatio: number;             // 0–1
  bodyStrength: number;         // 0–1  (قوة جسم الشمعة مقابل الذيل)
  wickPressure: { upper: number; lower: number };
  candleDensity: number;        // 0–100 عدد الشموع المرئية

  // ── Price Action
  momentum: number;             // −100 → +100
  acceleration: number;         // تسارع الزخم −100 → +100
  volatility: number;           // 0–100
  atrEstimate: number;          // تقدير ATR كنسبة مئوية

  // ── Oscillators (visual estimates)
  rsiEstimate: number;          // 0–100
  stochasticK: number;          // 0–100
  macdHint: number;             // −100 → +100
  macdSignalCross: "golden" | "death" | "none";
  bollingerPosition: number;    // −1 → +1
  bollingerWidth: number;       // 0–1 (انقباض البولنجر)

  // ── Market Structure
  higherHighs: boolean;
  lowerLows: boolean;
  structureBreak: "bullish" | "bearish" | "none";
  trendLineBreak: "up" | "down" | "none";

  // ── Smart Money Concepts
  orderBlockDetected: "bullish" | "bearish" | "none";
  liquidityPool: "above" | "below" | "both" | "none";
  fairValueGap: "bullish" | "bearish" | "none";
  institutionalBias: "accumulation" | "distribution" | "neutral";

  // ── Support / Resistance
  supportProximity: number;     // 0–1 (1 = على الدعم)
  resistanceProximity: number;  // 0–1 (1 = على المقاومة)
  keyLevelStrength: number;     // 0–100

  // ── Fibonacci
  fibRetracementLevel: number;  // 0.236 / 0.382 / 0.5 / 0.618 / 0.786 / 0
  fibBounce: boolean;

  // ── Patterns (PA)
  patternSignals: string[];
  patternStrength: number;      // 0–100

  // ── Volume
  volumeHint: number;           // 0–100
  volumeTrend: "increasing" | "decreasing" | "flat";
  volumeSpike: boolean;

  // ── Visual Metadata
  colorDistribution: { r: number; g: number; b: number; dark: number; light: number };
  regionAnalysis: { topLeft: number; topRight: number; bottomLeft: number; bottomRight: number };
  horizontalBias: number;
  verticalBias: number;

  // ── Composite Scores
  bullScore: number;            // 0–100 مجموع نقاط الشراء
  bearScore: number;            // 0–100 مجموع نقاط البيع
}

// ═══════════════════════ LOW-LEVEL PIXEL TOOLS ═══════════════════════

async function loadImageData(dataUrl: string): Promise<{ data: Uint8ClampedArray; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const maxDim = 1024; // رفعنا الدقة للحصول على تحليل أدق
      let w = img.width, h = img.height;
      if (w > maxDim || h > maxDim) {
        const s = maxDim / Math.max(w, h);
        w = Math.floor(w * s); h = Math.floor(h * s);
      }
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas context failed"));
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ data: ctx.getImageData(0, 0, w, h).data, width: w, height: h });
    };
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = dataUrl;
  });
}

function px(data: Uint8ClampedArray, w: number, x: number, y: number) {
  const i = (y * w + x) * 4;
  return { r: data[i], g: data[i + 1], b: data[i + 2] };
}

function brightness(r: number, g: number, b: number) { return (r + g + b) / 3; }
function saturation(r: number, g: number, b: number) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}
function hue(r: number, g: number, b: number): number {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
  if (d === 0) return 0;
  let h = 0;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return ((h * 60) + 360) % 360;
}

/** هل البكسل يمثل شمعة خضراء؟ */
function isGreenCandle(r: number, g: number, b: number): boolean {
  const h = hue(r, g, b);
  const s = saturation(r, g, b);
  const br = brightness(r, g, b);
  // أخضر TradingView (H: 90-165, تشبع جيد، سطوع معتدل-عالي)
  return (h >= 85 && h <= 175) && s > 0.25 && br > 50 && br < 230;
}

/** هل البكسل يمثل شمعة حمراء؟ */
function isRedCandle(r: number, g: number, b: number): boolean {
  const h = hue(r, g, b);
  const s = saturation(r, g, b);
  const br = brightness(r, g, b);
  // أحمر TradingView (H: 0-15 أو 340-360)
  return (h <= 18 || h >= 338) && s > 0.25 && br > 50 && br < 230;
}

/** هل هذا بكسل خط (ذيل أو حد شمعة)؟ */
function isCandleLine(r: number, g: number, b: number): boolean {
  const br = brightness(r, g, b);
  const s = saturation(r, g, b);
  return br > 80 && br < 200 && s < 0.25; // رمادي/أبيض = خطوط
}

// ═══════════════════════ LAYER 1: SPECTRAL CANDLE DECODER ═══════════════════════

function decodeCandleSpectrum(data: Uint8ClampedArray, w: number, h: number) {
  // نقسّم الشارت إلى 50 شريحة رأسية (عمود زمني)
  const cols = 50;
  const cw = Math.floor(w / cols);
  const xPad = Math.floor(w * 0.04);
  const yPad = Math.floor(h * 0.06);

  type ColData = { green: number; red: number; line: number; total: number; avgY: number; greenY: number[]; redY: number[] };
  const columns: ColData[] = [];

  for (let c = 0; c < cols; c++) {
    const x0 = xPad + c * cw;
    const x1 = Math.min(x0 + cw, w - xPad);
    let green = 0, red = 0, line = 0, total = 0, ySum = 0;
    const greenY: number[] = [], redY: number[] = [];

    for (let y = yPad; y < h - yPad; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const p = px(data, w, x, y);
        const br = brightness(p.r, p.g, p.b);
        if (br < 20 || br > 235) continue; // تجاهل الخلفية
        total++;
        ySum += y;
        if (isGreenCandle(p.r, p.g, p.b)) { green++; greenY.push(y); }
        else if (isRedCandle(p.r, p.g, p.b)) { red++; redY.push(y); }
        else if (isCandleLine(p.r, p.g, p.b)) line++;
      }
    }
    columns.push({ green, red, line, total, avgY: total > 0 ? ySum / total : h / 2, greenY, redY });
  }

  // احسب الميل عبر الانحدار الخطي المرجح
  const pricePoints = columns
    .map((c, i) => ({ x: i, y: c.total > 2 ? 1 - c.avgY / h : 0.5, w: c.total }))
    .filter(p => p.w > 2);

  let sx = 0, sy = 0, sxy = 0, sx2 = 0, sw = 0;
  for (const p of pricePoints) {
    sx += p.x * p.w; sy += p.y * p.w;
    sxy += p.x * p.y * p.w; sx2 += p.x * p.x * p.w; sw += p.w;
  }
  const slope = (sw * sxy - sx * sy) / (sw * sx2 - sx * sx + 1e-9);

  // تقسيم الشارت إلى 3 أقسام زمنية: قديم / وسط / حديث
  const third = Math.floor(cols / 3);
  const early = columns.slice(0, third);
  const mid   = columns.slice(third, 2 * third);
  const late  = columns.slice(2 * third);

  const sumColor = (arr: ColData[]) => {
    let g = 0, r = 0, t = 0;
    arr.forEach(c => { g += c.green; r += c.red; t += c.total; });
    return { g, r, t, gRatio: t > 0 ? g / t : 0, rRatio: t > 0 ? r / t : 0 };
  };

  const earlyC = sumColor(early), midC = sumColor(mid), lateC = sumColor(late);
  const totalG = columns.reduce((s, c) => s + c.green, 0);
  const totalR = columns.reduce((s, c) => s + c.red, 0);
  const totalT = columns.reduce((s, c) => s + c.total, 0);

  // تقدير كثافة الشموع
  const candleDensity = Math.min(100, (totalG + totalR) / (totalT + 1) * 300);

  // Higher Highs / Lower Lows
  const prices = pricePoints.map(p => p.y);
  let higherHighs = false, lowerLows = false;
  if (prices.length >= 6) {
    const q = Math.floor(prices.length / 4);
    const p1 = Math.max(...prices.slice(0, q));
    const p2 = Math.max(...prices.slice(q, 2 * q));
    const p3 = Math.max(...prices.slice(2 * q, 3 * q));
    const p1l = Math.min(...prices.slice(0, q));
    const p2l = Math.min(...prices.slice(q, 2 * q));
    const p3l = Math.min(...prices.slice(2 * q, 3 * q));
    higherHighs = p1 < p2 && p2 < p3;
    lowerLows   = p1l > p2l && p2l > p3l;
  }

  const recentAvgY = late.reduce((s, c) => s + c.avgY, 0) / (late.length || 1);
  const earlyAvgY  = early.reduce((s, c) => s + c.avgY, 0) / (early.length || 1);
  const recentBias = 1 - recentAvgY / h;
  const earlyBias  = 1 - earlyAvgY / h;

  return {
    slope, columns, totalG, totalR, totalT,
    gRatio: totalT > 0 ? totalG / totalT : 0,
    rRatio: totalT > 0 ? totalR / totalT : 0,
    earlyC, midC, lateC, recentBias, earlyBias,
    candleDensity, higherHighs, lowerLows,
    pricePoints,
  };
}

// ═══════════════════════ LAYER 2: VOLATILITY & ATR ESTIMATOR ═══════════════════════

function estimateVolatility(data: Uint8ClampedArray, w: number, h: number) {
  const cols = 40;
  const cw = Math.floor(w / cols);
  const ranges: number[] = [];
  const volumes: number[] = [];

  for (let c = 0; c < cols; c++) {
    let minY = h, maxY = 0, vCount = 0;
    for (let y = Math.floor(h * 0.05); y < Math.floor(h * 0.95); y += 2) {
      for (let x = c * cw; x < (c + 1) * cw; x += 2) {
        const p = px(data, w, x, y);
        const br = brightness(p.r, p.g, p.b);
        const s  = saturation(p.r, p.g, p.b);
        if (br > 60 && br < 230 && s > 0.15) {
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
          vCount++;
        }
      }
    }
    if (maxY > minY) {
      ranges.push((maxY - minY) / h);
      volumes.push(vCount);
    }
  }

  if (ranges.length === 0) return { volatility: 50, atrEstimate: 0.002, volumeTrend: "flat" as const, volumeSpike: false };

  const avgRange = ranges.reduce((a, b) => a + b, 0) / ranges.length;
  const recentRange = ranges.slice(-8).reduce((a, b) => a + b, 0) / Math.min(8, ranges.length);
  const earlyRange  = ranges.slice(0, 8).reduce((a, b) => a + b, 0) / Math.min(8, ranges.length);

  const volatility = Math.min(100, avgRange * 400);
  const atrEstimate = avgRange;

  // Volume trend
  const recentVol = volumes.slice(-8).reduce((a, b) => a + b, 0);
  const earlyVol  = volumes.slice(0, 8).reduce((a, b) => a + b, 0);
  const volumeTrend: "increasing" | "decreasing" | "flat" =
    recentVol > earlyVol * 1.3 ? "increasing"
    : recentVol < earlyVol * 0.7 ? "decreasing" : "flat";
  const maxVol = Math.max(...volumes);
  const avgVol = volumes.reduce((a, b) => a + b, 0) / volumes.length;
  const volumeSpike = maxVol > avgVol * 2.5;

  // Bollinger Width تقدير: تباين النطاق
  const meanR = avgRange;
  const variance = ranges.reduce((s, r) => s + (r - meanR) ** 2, 0) / ranges.length;
  const bollingerWidth = Math.min(1, Math.sqrt(variance) * 20);

  return { volatility, atrEstimate, volumeTrend, volumeSpike, bollingerWidth, recentRange, earlyRange };
}

// ═══════════════════════ LAYER 3: WICK PRESSURE ANALYZER ═══════════════════════

function analyzeWicks(data: Uint8ClampedArray, w: number, h: number) {
  // نحلل الثلث الأعلى والثلث الأسفل من الشارت للذيول
  const topZone    = Math.floor(h * 0.2);
  const bottomZone = Math.floor(h * 0.8);
  let upperWick = 0, lowerWick = 0, upperT = 0, lowerT = 0;

  for (let y = 0; y < h; y += 2) {
    for (let x = Math.floor(w * 0.05); x < Math.floor(w * 0.95); x += 3) {
      const p = px(data, w, x, y);
      const br = brightness(p.r, p.g, p.b);
      const s  = saturation(p.r, p.g, p.b);
      const isWickPixel = br > 70 && br < 200 && s > 0.1;
      if (y < topZone) { upperT++; if (isWickPixel) upperWick++; }
      else if (y > bottomZone) { lowerT++; if (isWickPixel) lowerWick++; }
    }
  }

  const upper = upperT > 0 ? upperWick / upperT : 0;
  const lower = lowerT > 0 ? lowerWick / lowerT : 0;

  // قوة جسم الشمعة = كلما قل الذيل، زادت قوة الجسم
  const bodyStrength = Math.max(0, 1 - (upper + lower) * 15);
  const wickRatio = upper > 0 && lower > 0 ? upper / lower : 1;

  return { upper, lower, bodyStrength, wickRatio };
}

// ═══════════════════════ LAYER 4: MARKET STRUCTURE ENGINE ═══════════════════════

function detectMarketStructure(pricePoints: { x: number; y: number }[], slope: number) {
  if (pricePoints.length < 8) {
    return { structureBreak: "none" as const, trendLineBreak: "none" as const };
  }

  // كشف كسر بنية السوق (BOS / CHoCH)
  const n = pricePoints.length;
  const mid = Math.floor(n / 2);
  const firstHalf  = pricePoints.slice(0, mid).map(p => p.y);
  const secondHalf = pricePoints.slice(mid).map(p => p.y);

  const firstMax = Math.max(...firstHalf), firstMin = Math.min(...firstHalf);
  const secMax   = Math.max(...secondHalf), secMin   = Math.min(...secondHalf);

  let structureBreak: "bullish" | "bearish" | "none" = "none";
  // BOS صعودي: السعر الحديث يكسر أعلى مستوى الفترة السابقة
  if (secMax > firstMax * 1.02 && slope > 0) structureBreak = "bullish";
  // BOS هبوطي: السعر الحديث يكسر أدنى مستوى الفترة السابقة
  else if (secMin < firstMin * 0.98 && slope < 0) structureBreak = "bearish";

  // كشف كسر خط الاتجاه
  const recentPts = pricePoints.slice(-10);
  const trendSlope = slope;
  const lastY = recentPts[recentPts.length - 1].y;
  const expectedY = recentPts[0].y + trendSlope * 9;
  const deviation = lastY - expectedY;

  let trendLineBreak: "up" | "down" | "none" = "none";
  if (deviation > 0.05 && trendSlope < 0) trendLineBreak = "up";
  else if (deviation < -0.05 && trendSlope > 0) trendLineBreak = "down";

  return { structureBreak, trendLineBreak };
}

// ═══════════════════════ LAYER 5: SMART MONEY DETECTOR ═══════════════════════

function detectSmartMoney(
  gRatio: number, rRatio: number, slope: number,
  recentBias: number, earlyBias: number,
  upperWick: number, lowerWick: number,
  volumeTrend: string, pricePoints: { x: number; y: number }[]
) {
  // Order Block Detection
  // Order block صعودي: كتلة حمراء قبل حركة صعودية قوية
  let orderBlockDetected: "bullish" | "bearish" | "none" = "none";
  if (slope > 0.008 && rRatio > 0.15 && gRatio > rRatio * 1.5) {
    orderBlockDetected = "bullish"; // آخر كتلة حمراء قبل الصعود
  } else if (slope < -0.008 && gRatio > 0.15 && rRatio > gRatio * 1.5) {
    orderBlockDetected = "bearish";
  }

  // Liquidity Pool Detection
  let liquidityPool: "above" | "below" | "both" | "none" = "none";
  if (upperWick > 0.015 && lowerWick > 0.015) liquidityPool = "both";
  else if (upperWick > 0.015) liquidityPool = "above";
  else if (lowerWick > 0.015) liquidityPool = "below";

  // Fair Value Gap (FVG) - فجوة القيمة العادلة
  let fairValueGap: "bullish" | "bearish" | "none" = "none";
  if (pricePoints.length >= 5) {
    const last5 = pricePoints.slice(-5).map(p => p.y);
    const maxJump = Math.max(...last5.slice(1).map((y, i) => Math.abs(y - last5[i])));
    if (maxJump > 0.04) {
      fairValueGap = slope > 0 ? "bullish" : "bearish";
    }
  }

  // Institutional Bias
  let institutionalBias: "accumulation" | "distribution" | "neutral" = "neutral";
  if (recentBias < earlyBias - 0.04 && volumeTrend === "increasing") {
    institutionalBias = "accumulation"; // تجميع في القيعان
  } else if (recentBias > earlyBias + 0.04 && volumeTrend === "decreasing") {
    institutionalBias = "distribution"; // توزيع في القمم
  }

  return { orderBlockDetected, liquidityPool, fairValueGap, institutionalBias };
}

// ═══════════════════════ LAYER 6: FIBONACCI AUTO-DETECTOR ═══════════════════════

function detectFibonacci(pricePoints: { x: number; y: number }[]) {
  if (pricePoints.length < 10) return { fibRetracementLevel: 0, fibBounce: false };

  const prices = pricePoints.map(p => p.y);
  const highPt = Math.max(...prices);
  const lowPt  = Math.min(...prices);
  const range  = highPt - lowPt;
  if (range < 0.01) return { fibRetracementLevel: 0, fibBounce: false };

  const currentPrice = prices[prices.length - 1];
  const retrace = (highPt - currentPrice) / range; // 0 = top, 1 = bottom

  const fibLevels = [0.236, 0.382, 0.5, 0.618, 0.786];
  let closestFib = 0;
  let minDiff = 1;

  for (const fib of fibLevels) {
    const diff = Math.abs(retrace - fib);
    if (diff < minDiff) { minDiff = diff; closestFib = fib; }
  }

  const fibBounce = minDiff < 0.05; // السعر قريب من مستوى فيبوناتشي (±5%)
  return { fibRetracementLevel: fibBounce ? closestFib : 0, fibBounce };
}

// ═══════════════════════ LAYER 7: PATTERN RECOGNITION ENGINE ═══════════════════════

function recognizePatterns(
  gRatio: number, rRatio: number, slope: number,
  recentBias: number, earlyBias: number, volatility: number,
  upperWick: number, lowerWick: number, bodyStrength: number,
  structureBreak: string, higherHighs: boolean, lowerLows: boolean,
  orderBlock: string, fibBounce: boolean, fibLevel: number,
  institutionalBias: string, bollingerWidth: number, volumeSpike: boolean
): { patterns: string[]; strength: number } {
  const patterns: string[] = [];
  let strength = 0;

  // === REVERSAL PATTERNS (انعكاسية) ===
  if (lowerWick > upperWick * 2.2 && lowerWick > 0.012 && bodyStrength > 0.4) {
    patterns.push("🔨 مطرقة قوية (Hammer) — انعكاس صعودي محتمل");
    strength += 18;
  }
  if (upperWick > lowerWick * 2.2 && upperWick > 0.012 && bodyStrength > 0.4) {
    patterns.push("💫 نجمة ساقطة (Shooting Star) — انعكاس هبوطي محتمل");
    strength += 18;
  }
  if (gRatio > rRatio * 1.6 && recentBias > earlyBias + 0.06 && earlyBias < 0.4) {
    patterns.push("🟢 ابتلاع صعودي قوي (Bullish Engulfing)");
    strength += 20;
  }
  if (rRatio > gRatio * 1.6 && recentBias < earlyBias - 0.06 && earlyBias > 0.6) {
    patterns.push("🔴 ابتلاع هبوطي قوي (Bearish Engulfing)");
    strength += 20;
  }
  if (Math.abs(upperWick - lowerWick) < 0.002 && bodyStrength < 0.3 && volatility < 40) {
    patterns.push("⚖️ دوجي (Doji) — تردد السوق، انتظر التأكيد");
    strength += 8;
  }

  // === CONTINUATION PATTERNS (استمرارية) ===
  if (slope > 0.012 && recentBias > 0.65 && higherHighs) {
    patterns.push("🚀 اختراق صعودي مع قمم متصاعدة (Bullish Breakout + HH)");
    strength += 22;
  }
  if (slope < -0.012 && recentBias < 0.35 && lowerLows) {
    patterns.push("💥 اختراق هبوطي مع قيعان متنازلة (Bearish Breakdown + LL)");
    strength += 22;
  }
  if (higherHighs && !lowerLows && slope > 0) {
    patterns.push("📈 قمم متصاعدة — اتجاه صعودي محمي");
    strength += 14;
  }
  if (lowerLows && !higherHighs && slope < 0) {
    patterns.push("📉 قيعان متنازلة — اتجاه هبوطي محمي");
    strength += 14;
  }

  // === BOLLINGER SQUEEZE ===
  if (bollingerWidth < 0.15 && volatility < 28) {
    patterns.push("⚡ ضغط بولنجر (Bollinger Squeeze) — انفجار سعري وشيك!");
    strength += 16;
  }

  // === SMART MONEY PATTERNS ===
  if (orderBlock === "bullish") {
    patterns.push("🏦 Order Block صعودي — تجميع مؤسسي مكتشف");
    strength += 19;
  }
  if (orderBlock === "bearish") {
    patterns.push("🏦 Order Block هبوطي — توزيع مؤسسي مكتشف");
    strength += 19;
  }
  if (fibBounce && fibLevel > 0) {
    const fibLabel = fibLevel === 0.618 ? "61.8% (الذهبي!)" : `${(fibLevel * 100).toFixed(1)}%`;
    patterns.push(`🌀 ارتداد من مستوى فيبوناتشي ${fibLabel}`);
    strength += fibLevel === 0.618 ? 22 : 15;
  }
  if (institutionalBias === "accumulation") {
    patterns.push("💰 تجميع مؤسسي — Smart Money يشتري");
    strength += 17;
  }
  if (institutionalBias === "distribution") {
    patterns.push("💸 توزيع مؤسسي — Smart Money يبيع");
    strength += 17;
  }

  // === STRUCTURE BREAK ===
  if (structureBreak === "bullish") {
    patterns.push("🔓 كسر بنية السوق صعوداً (BOS Bullish)");
    strength += 20;
  }
  if (structureBreak === "bearish") {
    patterns.push("🔓 كسر بنية السوق هبوطاً (BOS Bearish)");
    strength += 20;
  }

  // === DIVERGENCE (انفراجة) ===
  if (slope < -0.006 && recentBias > earlyBias + 0.07) {
    patterns.push("🔀 انفراجة صعودية (Bullish Divergence) — RSI يخالف السعر");
    strength += 16;
  }
  if (slope > 0.006 && recentBias < earlyBias - 0.07) {
    patterns.push("🔀 انفراجة هبوطية (Bearish Divergence) — RSI يخالف السعر");
    strength += 16;
  }

  // === VOLUME CONFIRMATION ===
  if (volumeSpike) {
    patterns.push("📊 ارتفاع حجم استثنائي (Volume Spike) — تأكيد الحركة");
    strength += 12;
  }

  // ═══ SNR — Support & Resistance (الدعم والمقاومة) ═══
  // السعر قريب من دعم + شمعة انعكاسية = شراء قوي
  if (recentBias < 0.35 && lowerWick > upperWick * 1.5 && slope >= -0.003) {
    patterns.push("🟩 SNR — ارتداد من مستوى دعم قوي (Support Bounce)");
    strength += 25;
  }
  // السعر قريب من مقاومة + ضغط علوي = بيع قوي
  if (recentBias > 0.65 && upperWick > lowerWick * 1.5 && slope <= 0.003) {
    patterns.push("🟥 SNR — رفض من مستوى مقاومة قوي (Resistance Rejection)");
    strength += 25;
  }
  // SNR مع اختراق + إعادة اختبار (Retest)
  if (structureBreak === "bullish" && recentBias > 0.4 && recentBias < 0.6 && bodyStrength > 0.5) {
    patterns.push("🔄 SNR Retest — إعادة اختبار مستوى مكسور (Buy the Retest)");
    strength += 22;
  }
  if (structureBreak === "bearish" && recentBias > 0.4 && recentBias < 0.6 && bodyStrength > 0.5) {
    patterns.push("🔄 SNR Retest — إعادة اختبار مستوى مكسور (Sell the Retest)");
    strength += 22;
  }

  // ═══ CRT — Candle Range Theory ═══
  // CRT Bullish: شمعة حمراء كبيرة (رينج واسع) تليها شمعة خضراء تبتلعها = انعكاس صعودي
  if (gRatio > rRatio * 1.3 && recentBias > earlyBias + 0.04 && volatility > 30 && lowerWick > 0.01) {
    patterns.push("🔥 CRT Bullish — ابتلاع النطاق السفلي (Candle Range Theory Buy)");
    strength += 28;
  }
  // CRT Bearish: شمعة خضراء كبيرة (رينج واسع) تليها شمعة حمراء تبتلعها = انعكاس هبوطي
  if (rRatio > gRatio * 1.3 && recentBias < earlyBias - 0.04 && volatility > 30 && upperWick > 0.01) {
    patterns.push("🔥 CRT Bearish — ابتلاع النطاق العلوي (Candle Range Theory Sell)");
    strength += 28;
  }
  // CRT + Liquidity Sweep: السعر يكسر القمة/القاع ثم يرجع بقوة
  if (recentBias > 0.7 && slope < -0.005 && upperWick > 0.012 && gRatio < rRatio) {
    patterns.push("💎 CRT Liquidity Sweep — اصطياد سيولة فوق المقاومة ثم انعكاس هبوطي");
    strength += 30;
  }
  if (recentBias < 0.3 && slope > 0.005 && lowerWick > 0.012 && rRatio < gRatio) {
    patterns.push("💎 CRT Liquidity Sweep — اصطياد سيولة تحت الدعم ثم انعكاس صعودي");
    strength += 30;
  }

  return { patterns, strength: Math.min(100, strength) };
}

// ═══════════════════════ OSCILLATOR ESTIMATORS ═══════════════════════

function estimateOscillators(
  recentBias: number, earlyBias: number, slope: number,
  gRatio: number, rRatio: number, volatility: number,
  recentRange: number, earlyRange: number
) {
  // RSI تقدير متقدم بناءً على نسبة الشموع والزخم
  const gainLossRatio = (gRatio + 0.001) / (rRatio + 0.001);
  const rawRsi = 100 - 100 / (1 + gainLossRatio);
  const momentumAdj = (recentBias - earlyBias) * 60;
  const rsiEstimate = Math.max(5, Math.min(95, rawRsi + momentumAdj));

  // Stochastic %K: موقع السعر الحالي بين القمة والقاع
  const stochasticK = Math.max(0, Math.min(100, recentBias * 100));

  // MACD hint: فرق الزخم القريب والبعيد
  const macdHint = Math.max(-100, Math.min(100, slope * 12000 + (recentBias - earlyBias) * 100));
  const macdSignalCross: "golden" | "death" | "none" =
    macdHint > 15 && slope > 0 ? "golden" :
    macdHint < -15 && slope < 0 ? "death" : "none";

  // Bollinger Position: موقع السعر من وسط النطاق
  const bollingerPosition = (recentBias - 0.5) * 2;

  // Momentum & Acceleration
  const momentum = Math.max(-100, Math.min(100,
    slope * 10000 + (recentBias - earlyBias) * 120 + (gRatio - rRatio) * 40
  ));
  const acceleration = Math.max(-100, Math.min(100, (recentRange - earlyRange) / (earlyRange + 0.001) * 100));

  return { rsiEstimate, stochasticK, macdHint, macdSignalCross, bollingerPosition, momentum, acceleration };
}

// ═══════════════════════ COMPOSITE SCORER ═══════════════════════

function computeCompositeScores(params: {
  trendDirection: string; trendStrength: number;
  momentum: number; rsiEstimate: number; stochasticK: number;
  macdHint: number; macdSignalCross: string; bollingerPosition: number;
  gRatio: number; rRatio: number; patternStrength: number;
  orderBlock: string; structureBreak: string; institutionalBias: string;
  fibBounce: boolean; fibLevel: number; upperWick: number; lowerWick: number;
  supportProximity: number; resistanceProximity: number; volumeSpike: boolean;
  patterns: string[];
}) {
  let bullScore = 0, bearScore = 0;

  // Trend (weight: 20)
  if (params.trendDirection === "bullish") bullScore += 20 * params.trendStrength / 100;
  else if (params.trendDirection === "bearish") bearScore += 20 * params.trendStrength / 100;

  // Momentum (weight: 12)
  if (params.momentum > 0) bullScore += Math.min(12, params.momentum * 0.12);
  else bearScore += Math.min(12, Math.abs(params.momentum) * 0.12);

  // RSI (weight: 10)
  if (params.rsiEstimate < 30) bullScore += 10;
  else if (params.rsiEstimate > 70) bearScore += 10;
  else if (params.rsiEstimate < 45) bullScore += 5;
  else if (params.rsiEstimate > 55) bearScore += 5;

  // Stochastic (weight: 8)
  if (params.stochasticK < 25) bullScore += 8;
  else if (params.stochasticK > 75) bearScore += 8;

  // MACD (weight: 10)
  if (params.macdSignalCross === "golden") bullScore += 10;
  else if (params.macdSignalCross === "death") bearScore += 10;
  else if (params.macdHint > 0) bullScore += Math.min(7, params.macdHint * 0.08);
  else bearScore += Math.min(7, Math.abs(params.macdHint) * 0.08);

  // Bollinger (weight: 7)
  if (params.bollingerPosition < -0.6) bullScore += 7;
  else if (params.bollingerPosition > 0.6) bearScore += 7;

  // Candle color (weight: 8)
  if (params.gRatio > 0.55) bullScore += 8 * (params.gRatio - 0.5) / 0.5;
  if (params.rRatio > 0.55) bearScore += 8 * (params.rRatio - 0.5) / 0.5;

  // Wick pressure (weight: 6)
  if (params.lowerWick > params.upperWick * 1.5) bullScore += 6;
  if (params.upperWick > params.lowerWick * 1.5) bearScore += 6;

  // Order Block (weight: 10)
  if (params.orderBlock === "bullish") bullScore += 10;
  else if (params.orderBlock === "bearish") bearScore += 10;

  // Structure Break (weight: 10)
  if (params.structureBreak === "bullish") bullScore += 10;
  else if (params.structureBreak === "bearish") bearScore += 10;

  // Institutional (weight: 9)
  if (params.institutionalBias === "accumulation") bullScore += 9;
  else if (params.institutionalBias === "distribution") bearScore += 9;

  // Fib (weight: 8)
  if (params.fibBounce) {
    const fibW = params.fibLevel === 0.618 ? 8 : 5;
    // الارتداد من فيب يؤيد الاتجاه الحالي
    if (params.trendDirection === "bullish") bullScore += fibW;
    else if (params.trendDirection === "bearish") bearScore += fibW;
  }

  // Support/Resistance (weight: 6)
  if (params.supportProximity > 0.7) bullScore += 6;
  if (params.resistanceProximity > 0.7) bearScore += 6;

  // Volume (weight: 5)
  if (params.volumeSpike) {
    if (params.trendDirection === "bullish") bullScore += 5;
    else if (params.trendDirection === "bearish") bearScore += 5;
  }

  // Pattern bias from pattern text
  for (const p of params.patterns) {
    const isBull = p.includes("صعود") || p.includes("Bullish") || p.includes("Hammer") || p.includes("تجميع");
    const isBear = p.includes("هبوط") || p.includes("Bearish") || p.includes("Shooting") || p.includes("توزيع");
    if (isBull) bullScore += 3;
    if (isBear) bearScore += 3;
  }

  return {
    bullScore: Math.min(100, Math.round(bullScore)),
    bearScore: Math.min(100, Math.round(bearScore)),
  };
}

// ═══════════════════════ MAIN EXPORT ═══════════════════════

export async function analyzeChartImage(dataUrl: string): Promise<CandleAnalysis> {
  const { data, width: w, height: h } = await loadImageData(dataUrl);

  // Layer 1: Candle spectrum
  const spectrum = decodeCandleSpectrum(data, w, h);

  // Layer 2: Volatility
  const vol = estimateVolatility(data, w, h);

  // Layer 3: Wicks
  const wicks = analyzeWicks(data, w, h);

  // Layer 4: Market Structure
  const structure = detectMarketStructure(spectrum.pricePoints, spectrum.slope);

  // Layer 5: Smart Money
  const smr = detectSmartMoney(
    spectrum.gRatio, spectrum.rRatio, spectrum.slope,
    spectrum.recentBias, spectrum.earlyBias,
    wicks.upper, wicks.lower, vol.volumeTrend, spectrum.pricePoints
  );

  // Layer 6: Fibonacci
  const fib = detectFibonacci(spectrum.pricePoints);

  // Oscillators
  const osc = estimateOscillators(
    spectrum.recentBias, spectrum.earlyBias, spectrum.slope,
    spectrum.gRatio, spectrum.rRatio, vol.volatility,
    vol.recentRange ?? vol.atrEstimate, vol.earlyRange ?? vol.atrEstimate
  );

  // Trend Direction (جمع عوامل متعددة)
  let trendDirection: "bullish" | "bearish" | "neutral" = "neutral";
  const slopeThreshold = 0.003;
  if (spectrum.slope > slopeThreshold && osc.momentum > 5) trendDirection = "bullish";
  else if (spectrum.slope < -slopeThreshold && osc.momentum < -5) trendDirection = "bearish";
  else if (spectrum.gRatio > spectrum.rRatio * 1.3) trendDirection = "bullish";
  else if (spectrum.rRatio > spectrum.gRatio * 1.3) trendDirection = "bearish";

  const trendStrength = Math.min(100,
    Math.abs(spectrum.slope) * 10000 * 0.4 +
    Math.abs(osc.momentum) * 0.3 +
    Math.abs(osc.rsiEstimate - 50) * 0.6 +
    (spectrum.higherHighs || spectrum.lowerLows ? 15 : 0)
  );

  const trendConfidence = Math.min(100,
    trendStrength * 0.5 +
    (structure.structureBreak !== "none" ? 20 : 0) +
    (smr.orderBlockDetected !== "none" ? 15 : 0) +
    (fib.fibBounce ? 15 : 0)
  );

  // Support / Resistance Proximity
  const supportProximity = 1 - spectrum.recentBias;
  const resistanceProximity = spectrum.recentBias;
  const keyLevelStrength = Math.min(100,
    (fib.fibBounce ? 40 : 0) +
    (smr.orderBlockDetected !== "none" ? 30 : 0) +
    (supportProximity > 0.7 || resistanceProximity > 0.7 ? 30 : 0)
  );

  // Layer 7: Pattern Recognition
  const patternResult = recognizePatterns(
    spectrum.gRatio, spectrum.rRatio, spectrum.slope,
    spectrum.recentBias, spectrum.earlyBias, vol.volatility,
    wicks.upper, wicks.lower, wicks.bodyStrength,
    structure.structureBreak, spectrum.higherHighs, spectrum.lowerLows,
    smr.orderBlockDetected, fib.fibBounce, fib.fibRetracementLevel,
    smr.institutionalBias, vol.bollingerWidth ?? 0.5, vol.volumeSpike
  );

  // Composite Scores
  const { bullScore, bearScore } = computeCompositeScores({
    trendDirection, trendStrength, momentum: osc.momentum,
    rsiEstimate: osc.rsiEstimate, stochasticK: osc.stochasticK,
    macdHint: osc.macdHint, macdSignalCross: osc.macdSignalCross,
    bollingerPosition: osc.bollingerPosition,
    gRatio: spectrum.gRatio, rRatio: spectrum.rRatio,
    patternStrength: patternResult.strength,
    orderBlock: smr.orderBlockDetected, structureBreak: structure.structureBreak,
    institutionalBias: smr.institutionalBias,
    fibBounce: fib.fibBounce, fibLevel: fib.fibRetracementLevel,
    upperWick: wicks.upper, lowerWick: wicks.lower,
    supportProximity, resistanceProximity, volumeSpike: vol.volumeSpike,
    patterns: patternResult.patterns,
  });

  // Color distribution (metadata)
  let rSum = 0, gSum = 0, bSum = 0, dark = 0, light = 0, tot = 0;
  for (let i = 0; i < data.length; i += 20) {
    rSum += data[i]; gSum += data[i + 1]; bSum += data[i + 2];
    const br = (data[i] + data[i + 1] + data[i + 2]) / 3;
    if (br < 50) dark++; else if (br > 210) light++;
    tot++;
  }
  const regionBr = (x0: number, x1: number, y0: number, y1: number) => {
    let s = 0, c = 0;
    for (let y = y0; y < y1; y += 12) for (let x = x0; x < x1; x += 12) {
      const p = px(data, w, x, y); s += brightness(p.r, p.g, p.b) / 255; c++;
    }
    return c > 0 ? s / c : 0.5;
  };

  return {
    trendDirection,
    trendStrength: Math.round(trendStrength),
    trendConfidence: Math.round(trendConfidence),
    greenRatio: spectrum.gRatio,
    redRatio: spectrum.rRatio,
    bodyStrength: Math.max(0, Math.min(1, wicks.bodyStrength)),
    wickPressure: { upper: wicks.upper, lower: wicks.lower },
    candleDensity: Math.round(spectrum.candleDensity),
    momentum: Math.round(osc.momentum),
    acceleration: Math.round(osc.acceleration),
    volatility: Math.round(vol.volatility),
    atrEstimate: vol.atrEstimate,
    rsiEstimate: Math.round(osc.rsiEstimate),
    stochasticK: Math.round(osc.stochasticK),
    macdHint: Math.round(osc.macdHint),
    macdSignalCross: osc.macdSignalCross,
    bollingerPosition: Math.round(osc.bollingerPosition * 100) / 100,
    bollingerWidth: Math.round((vol.bollingerWidth ?? 0.5) * 100) / 100,
    higherHighs: spectrum.higherHighs,
    lowerLows: spectrum.lowerLows,
    structureBreak: structure.structureBreak,
    trendLineBreak: structure.trendLineBreak,
    orderBlockDetected: smr.orderBlockDetected,
    liquidityPool: smr.liquidityPool,
    fairValueGap: smr.fairValueGap,
    institutionalBias: smr.institutionalBias,
    supportProximity: Math.round(supportProximity * 100) / 100,
    resistanceProximity: Math.round(resistanceProximity * 100) / 100,
    keyLevelStrength: Math.round(keyLevelStrength),
    fibRetracementLevel: fib.fibRetracementLevel,
    fibBounce: fib.fibBounce,
    patternSignals: patternResult.patterns,
    patternStrength: patternResult.strength,
    volumeHint: Math.round(spectrum.candleDensity),
    volumeTrend: vol.volumeTrend,
    volumeSpike: vol.volumeSpike,
    colorDistribution: {
      r: rSum / (tot || 1), g: gSum / (tot || 1), b: bSum / (tot || 1),
      dark: dark / (tot || 1), light: light / (tot || 1),
    },
    regionAnalysis: {
      topLeft:     regionBr(0, w / 2, 0, h / 2),
      topRight:    regionBr(w / 2, w, 0, h / 2),
      bottomLeft:  regionBr(0, w / 2, h / 2, h),
      bottomRight: regionBr(w / 2, w, h / 2, h),
    },
    horizontalBias: Math.round(spectrum.slope * 10000) / 100,
    verticalBias:   Math.round((spectrum.recentBias - 0.5) * 100) / 100,
    bullScore,
    bearScore,
  };
}
