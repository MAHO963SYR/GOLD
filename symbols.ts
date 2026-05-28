// بيانات الرموز المتاحة للتحليل

export interface SymbolInfo {
  symbol: string;
  name: string;
  nameAr: string;
  assetType: "gold" | "forex" | "crypto";
  defaultPrice: number;
  decimals: number;
  pipValue: number;
  icon: string;
  color: string;
}

export const SYMBOLS: SymbolInfo[] = [
  // الذهب والمعادن
  {
    symbol: "XAUUSD",
    name: "Gold / US Dollar",
    nameAr: "الذهب مقابل الدولار",
    assetType: "gold",
    defaultPrice: 4504.54,
    decimals: 2,
    pipValue: 0.01,
    icon: "🥇",
    color: "#FCD34D",
  },
  {
    symbol: "XAGUSD",
    name: "Silver / US Dollar",
    nameAr: "الفضة مقابل الدولار",
    assetType: "gold",
    defaultPrice: 31.25,
    decimals: 3,
    pipValue: 0.001,
    icon: "🥈",
    color: "#CBD5E1",
  },

  // أزواج العملات الرئيسية
  {
    symbol: "EURUSD",
    name: "Euro / US Dollar",
    nameAr: "اليورو / دولار",
    assetType: "forex",
    defaultPrice: 1.0850,
    decimals: 5,
    pipValue: 0.0001,
    icon: "🇪🇺",
    color: "#3B82F6",
  },
  {
    symbol: "GBPUSD",
    name: "British Pound / US Dollar",
    nameAr: "الجنيه / دولار",
    assetType: "forex",
    defaultPrice: 1.2680,
    decimals: 5,
    pipValue: 0.0001,
    icon: "🇬🇧",
    color: "#8B5CF6",
  },
  {
    symbol: "USDJPY",
    name: "US Dollar / Japanese Yen",
    nameAr: "دولار / ين",
    assetType: "forex",
    defaultPrice: 149.85,
    decimals: 3,
    pipValue: 0.01,
    icon: "🇯🇵",
    color: "#EF4444",
  },
  {
    symbol: "USDCHF",
    name: "US Dollar / Swiss Franc",
    nameAr: "دولار / فرنك",
    assetType: "forex",
    defaultPrice: 0.8820,
    decimals: 5,
    pipValue: 0.0001,
    icon: "🇨🇭",
    color: "#DC2626",
  },
  {
    symbol: "AUDUSD",
    name: "Australian Dollar / US Dollar",
    nameAr: "أسترالي / دولار",
    assetType: "forex",
    defaultPrice: 0.6580,
    decimals: 5,
    pipValue: 0.0001,
    icon: "🇦🇺",
    color: "#10B981",
  },
  {
    symbol: "USDCAD",
    name: "US Dollar / Canadian Dollar",
    nameAr: "دولار / كندي",
    assetType: "forex",
    defaultPrice: 1.3620,
    decimals: 5,
    pipValue: 0.0001,
    icon: "🇨🇦",
    color: "#F59E0B",
  },
  {
    symbol: "NZDUSD",
    name: "New Zealand Dollar / US Dollar",
    nameAr: "نيوزلندي / دولار",
    assetType: "forex",
    defaultPrice: 0.6120,
    decimals: 5,
    pipValue: 0.0001,
    icon: "🇳🇿",
    color: "#14B8A6",
  },

  // أزواج الين المتقاطعة
  {
    symbol: "EURJPY",
    name: "Euro / Japanese Yen",
    nameAr: "يورو / ين",
    assetType: "forex",
    defaultPrice: 162.55,
    decimals: 3,
    pipValue: 0.01,
    icon: "💶",
    color: "#6366F1",
  },
  {
    symbol: "GBPJPY",
    name: "British Pound / Japanese Yen",
    nameAr: "جنيه / ين",
    assetType: "forex",
    defaultPrice: 190.25,
    decimals: 3,
    pipValue: 0.01,
    icon: "💷",
    color: "#A855F7",
  },

  // العملات الرقمية - Crypto
  {
    symbol: "BTCUSD",
    name: "Bitcoin / US Dollar",
    nameAr: "بيتكوين / دولار",
    assetType: "crypto",
    defaultPrice: 96450.00,
    decimals: 2,
    pipValue: 1.00,
    icon: "₿",
    color: "#F7931A",
  },
  {
    symbol: "ETHUSD",
    name: "Ethereum / US Dollar",
    nameAr: "إيثيريوم / دولار",
    assetType: "crypto",
    defaultPrice: 3450.00,
    decimals: 2,
    pipValue: 0.10,
    icon: "Ξ",
    color: "#627EEA",
  },
  {
    symbol: "SOLUSD",
    name: "Solana / US Dollar",
    nameAr: "سولانا / دولار",
    assetType: "crypto",
    defaultPrice: 178.00,
    decimals: 4,
    pipValue: 0.01,
    icon: "◎",
    color: "#9945FF",
  },
  {
    symbol: "XRPUSD",
    name: "Ripple / US Dollar",
    nameAr: "ريبل / دولار",
    assetType: "crypto",
    defaultPrice: 2.42,
    decimals: 5,
    pipValue: 0.0001,
    icon: "💧",
    color: "#00AAE4",
  },
  {
    symbol: "BNBUSD",
    name: "Binance Coin / US Dollar",
    nameAr: "بينانس / دولار",
    assetType: "crypto",
    defaultPrice: 685.00,
    decimals: 3,
    pipValue: 0.01,
    icon: "🟡",
    color: "#F0B90B",
  },
];

export const TIMEFRAMES = [
  { value: "1M", label: "دقيقة", labelEn: "1 Minute", weight: "weight-low" },
  { value: "5M", label: "5 دقائق", labelEn: "5 Minutes", weight: "weight-medium" },
  { value: "15M", label: "15 دقيقة", labelEn: "15 Minutes", weight: "weight-high" },
  { value: "1H", label: "ساعة", labelEn: "1 Hour", weight: "weight-highest" },
] as const;

export type TimeframeValue = (typeof TIMEFRAMES)[number]["value"];
