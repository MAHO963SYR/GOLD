import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { signals } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

// GET: جلب آخر الصفقات
export async function GET(req: NextRequest) {
  try {
    const limitParam = req.nextUrl.searchParams.get("limit") || "20";
    const limit = Math.min(100, Math.max(1, parseInt(limitParam)));
    const symbol = req.nextUrl.searchParams.get("symbol");

    const rows = symbol
      ? await db
          .select()
          .from(signals)
          .where(eq(signals.symbol, symbol))
          .orderBy(desc(signals.createdAt))
          .limit(limit)
      : await db.select().from(signals).orderBy(desc(signals.createdAt)).limit(limit);

    return NextResponse.json({ ok: true, signals: rows });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || "Unknown error" }, { status: 500 });
  }
}

// POST: حفظ صفقة جديدة
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      symbol,
      assetType,
      direction,
      entryPrice,
      stopLoss,
      takeProfit1,
      takeProfit2,
      takeProfit3,
      confidence,
      riskReward,
      timeframe,
      strategy,
      reasons,
      indicators,
    } = body;

    const [inserted] = await db
      .insert(signals)
      .values({
        symbol,
        assetType,
        direction,
        entryPrice,
        stopLoss,
        takeProfit1,
        takeProfit2: takeProfit2 ?? null,
        takeProfit3: takeProfit3 ?? null,
        confidence,
        riskReward,
        timeframe,
        strategy,
        reasons,
        indicators,
        status: "open",
      })
      .returning();

    return NextResponse.json({ ok: true, signal: inserted });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || "Unknown error" }, { status: 500 });
  }
}
