"use client";

import { useRef, useEffect } from "react";
import type { TradingSignal } from "@/lib/signalEngine";
import type { SymbolInfo } from "@/lib/symbols";

interface Props {
  signal: TradingSignal;
  symbol: SymbolInfo;
  currentPrice: number;
}

/**
 * يرسم صورة شارت مبسطة مع مناطق الدخول و SL و TP مرسومة عليها
 * + مسار السعر المتوقع
 */
export function TradeChart({ signal, symbol, currentPrice }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isBuy = signal.direction === "BUY";

  const entry = currentPrice; // الدخول = السعر الحالي بالضبط
  const sl    = currentPrice * signal.stopLossMultiplier;
  const tp1   = currentPrice * signal.takeProfit1Multiplier;
  const tp2   = currentPrice * signal.takeProfit2Multiplier;
  const tp3   = currentPrice * signal.takeProfit3Multiplier;
  const fmt   = (n: number) => n.toFixed(symbol.decimals);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.scale(dpr, dpr);

    // ── Background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#0c1220");
    grad.addColorStop(1, "#060a14");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // ── Price range
    const allPrices = [entry, sl, tp1, tp2, tp3];
    const minP = Math.min(...allPrices);
    const maxP = Math.max(...allPrices);
    const range = maxP - minP;
    const padding = range * 0.15;
    const priceTop = maxP + padding;
    const priceBot = minP - padding;
    const priceRange = priceTop - priceBot;

    const chartLeft = 20;
    const chartRight = W - 90;
    const chartTop = 30;
    const chartBot = H - 25;
    const chartH = chartBot - chartTop;
    const chartW = chartRight - chartLeft;

    const priceToY = (p: number) => chartTop + (1 - (p - priceBot) / priceRange) * chartH;
    const yToPrice = (y: number) => priceBot + (1 - (y - chartTop) / chartH) * priceRange;

    // ── Grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const y = chartTop + (chartH / 6) * i;
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 8; i++) {
      const x = chartLeft + (chartW / 8) * i;
      ctx.beginPath();
      ctx.moveTo(x, chartTop);
      ctx.lineTo(x, chartBot);
      ctx.stroke();
    }

    // ── TP3 Zone (green faded)
    const tp3Y = priceToY(tp3);
    const tp1Y = priceToY(tp1);
    const entryY = priceToY(entry);
    const slY = priceToY(sl);

    // TP zone
    const tpTop = isBuy ? tp3Y : entryY;
    const tpBot = isBuy ? entryY : tp3Y;
    const tpGrad = ctx.createLinearGradient(0, tpTop, 0, tpBot);
    tpGrad.addColorStop(0, "rgba(34,197,94,0.12)");
    tpGrad.addColorStop(1, "rgba(34,197,94,0.02)");
    ctx.fillStyle = tpGrad;
    ctx.fillRect(chartLeft, tpTop, chartW, tpBot - tpTop);

    // SL zone
    const slTop = isBuy ? entryY : slY;
    const slBot = isBuy ? slY : entryY;
    const slGrad = ctx.createLinearGradient(0, slTop, 0, slBot);
    slGrad.addColorStop(0, "rgba(239,68,68,0.02)");
    slGrad.addColorStop(1, "rgba(239,68,68,0.15)");
    ctx.fillStyle = slGrad;
    ctx.fillRect(chartLeft, slTop, chartW, slBot - slTop);

    // ── Draw levels (SL, Entry, TPs)
    const drawLevel = (y: number, label: string, price: string, color: string, dash: number[] = []) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();
      ctx.restore();

      // Label on right
      const lblW = 85;
      const lblH = 18;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.2;
      ctx.fillRect(chartRight + 2, y - lblH / 2, lblW, lblH);
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.font = "bold 10px JetBrains Mono, monospace";
      ctx.textAlign = "left";
      ctx.fillText(price, chartRight + 5, y + 4);

      // Label on left
      ctx.font = "bold 9px Cairo, sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.7;
      ctx.fillText(label, chartRight - 5, y - 5);
      ctx.globalAlpha = 1;
    };

    // SL
    drawLevel(slY, "🛡️ وقف الخسارة", fmt(sl), "#ef4444", [4, 4]);

    // Entry
    drawLevel(entryY, "🎯 الدخول", fmt(entry), "#3b82f6");

    // TP1
    drawLevel(priceToY(tp1), "هدف 1", fmt(tp1), "#22c55e", [6, 3]);

    // TP2
    drawLevel(priceToY(tp2), "هدف 2", fmt(tp2), "#84cc16", [6, 3]);

    // TP3
    drawLevel(tp3Y, "🏆 هدف 3", fmt(tp3), "#eab308", [6, 3]);

    // ── Price path arrow
    ctx.save();
    const arrowStartX = chartLeft + chartW * 0.35;
    const arrowEndX   = chartLeft + chartW * 0.85;
    const arrowStartY = entryY;
    const arrowEndY   = priceToY(tp2);

    // Curved path
    ctx.strokeStyle = isBuy ? "#22c55e" : "#ef4444";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(arrowStartX, arrowStartY);

    // curve with slight pullback then surge
    const cp1X = arrowStartX + chartW * 0.1;
    const cp1Y = arrowStartY + (isBuy ? 15 : -15); // pullback
    const cp2X = arrowStartX + chartW * 0.25;
    const cp2Y = arrowEndY + (isBuy ? 10 : -10);
    ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, arrowEndX, arrowEndY);
    ctx.stroke();

    // Arrowhead
    const angle = Math.atan2(arrowEndY - cp2Y, arrowEndX - cp2X);
    const headLen = 12;
    ctx.beginPath();
    ctx.moveTo(arrowEndX, arrowEndY);
    ctx.lineTo(arrowEndX - headLen * Math.cos(angle - 0.4), arrowEndY - headLen * Math.sin(angle - 0.4));
    ctx.lineTo(arrowEndX - headLen * Math.cos(angle + 0.4), arrowEndY - headLen * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fillStyle = isBuy ? "#22c55e" : "#ef4444";
    ctx.fill();
    ctx.restore();

    // ── Fake candles (decorative)
    const candleCount = 30;
    const candleW = Math.max(3, chartW / candleCount - 2);
    const midPrice = entry;
    for (let i = 0; i < candleCount; i++) {
      const x = chartLeft + (chartW / candleCount) * i;
      const noise = (Math.sin(i * 2.1) * 0.3 + Math.cos(i * 1.3) * 0.2) * range * 0.3;
      const trend = isBuy ? (i / candleCount) * range * 0.25 : -(i / candleCount) * range * 0.25;
      const open = midPrice + noise + trend - range * 0.1;
      const close = open + (Math.random() - 0.45) * range * 0.08;
      const high = Math.max(open, close) + Math.random() * range * 0.03;
      const low = Math.min(open, close) - Math.random() * range * 0.03;

      const isUp = close > open;
      const bodyTop = priceToY(Math.max(open, close));
      const bodyBot = priceToY(Math.min(open, close));
      const wickTop = priceToY(high);
      const wickBot = priceToY(low);

      // Wick
      ctx.strokeStyle = isUp ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + candleW / 2, wickTop);
      ctx.lineTo(x + candleW / 2, wickBot);
      ctx.stroke();

      // Body
      ctx.fillStyle = isUp ? "rgba(34,197,94,0.6)" : "rgba(239,68,68,0.6)";
      const bodyH = Math.max(1, bodyBot - bodyTop);
      ctx.fillRect(x, bodyTop, candleW, bodyH);
    }

    // ── Title
    ctx.font = "bold 13px Cairo, sans-serif";
    ctx.fillStyle = "#f59e0b";
    ctx.textAlign = "right";
    ctx.fillText(`SCALP AI — ${symbol.symbol} ${isBuy ? "شراء ▲" : "بيع ▼"}`, W - 15, 18);

    // ── Pips labels
    const pipVal = symbol.pipValue;
    const slPips = Math.round(Math.abs(entry - sl) / pipVal);
    const tp1Pips = Math.round(Math.abs(tp1 - entry) / pipVal);
    const tp2Pips = Math.round(Math.abs(tp2 - entry) / pipVal);
    const tp3Pips = Math.round(Math.abs(tp3 - entry) / pipVal);

    ctx.font = "bold 9px JetBrains Mono, monospace";
    ctx.textAlign = "center";

    // SL pips
    ctx.fillStyle = "#ef4444";
    ctx.fillText(`-${slPips} pips`, chartLeft + chartW * 0.15, (entryY + slY) / 2 + 3);

    // TP pips
    ctx.fillStyle = "#22c55e";
    ctx.fillText(`+${tp1Pips}`, chartLeft + chartW * 0.15, (entryY + priceToY(tp1)) / 2 + 3);
    ctx.fillStyle = "#84cc16";
    ctx.fillText(`+${tp2Pips}`, chartLeft + chartW * 0.15, (priceToY(tp1) + priceToY(tp2)) / 2 + 3);
    ctx.fillStyle = "#eab308";
    ctx.fillText(`+${tp3Pips}`, chartLeft + chartW * 0.15, (priceToY(tp2) + tp3Y) / 2 + 3);

    // Strategy label bottom
    ctx.font = "10px Cairo, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.textAlign = "center";
    ctx.fillText(signal.strategy.slice(0, 50), W / 2, H - 6);

  }, [signal, symbol, currentPrice, isBuy, entry, sl, tp1, tp2, tp3]);

  const downloadChart = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `SCALP-AI_${symbol.symbol}_${signal.direction}_${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="glass rounded-2xl overflow-hidden border border-white/10">
      <div className="p-3 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-sm">📊</div>
          <h3 className="font-bold text-sm">صورة التحليل</h3>
        </div>
        <button
          onClick={downloadChart}
          className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold transition-all active:scale-95"
        >
          📥 تحميل الصورة
        </button>
      </div>
      <div className="p-2 bg-black/30">
        <canvas
          ref={canvasRef}
          width={520}
          height={340}
          className="w-full rounded-xl"
          style={{ imageRendering: "auto" }}
        />
      </div>
    </div>
  );
}
