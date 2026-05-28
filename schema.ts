import { pgTable, serial, text, integer, real, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";

export const signals = pgTable("signals", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  assetType: text("asset_type").notNull(), // gold | forex | crypto
  direction: text("direction").notNull(), // BUY | SELL
  entryPrice: real("entry_price").notNull(),
  stopLoss: real("stop_loss").notNull(),
  takeProfit1: real("take_profit_1").notNull(),
  takeProfit2: real("take_profit_2"),
  takeProfit3: real("take_profit_3"),
  confidence: integer("confidence").notNull(), // 0-100
  riskReward: real("risk_reward").notNull(),
  timeframe: text("timeframe").notNull(),
  strategy: text("strategy").notNull(),
  reasons: jsonb("reasons").$type<string[]>().notNull(),
  indicators: jsonb("indicators").$type<Record<string, number>>().notNull(),
  status: text("status").notNull().default("open"), // open | hit_tp | hit_sl | cancelled
  pnlPercent: real("pnl_percent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  closedAt: timestamp("closed_at"),
});

export const analysisSessions = pgTable("analysis_sessions", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  timeframes: jsonb("timeframes").$type<string[]>().notNull(),
  imageCount: integer("image_count").notNull(),
  marketBias: text("market_bias").notNull(), // bullish | bearish | neutral
  volatility: real("volatility").notNull(),
  trendStrength: integer("trend_strength").notNull(),
  supportLevel: real("support_level"),
  resistanceLevel: real("resistance_level"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
