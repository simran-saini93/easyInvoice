export const CURRENCIES = [
  { code: "USD", label: "USD — US Dollar",           symbol: "$"  },
  { code: "EUR", label: "EUR — Euro",                symbol: "€"  },
  { code: "GBP", label: "GBP — British Pound",       symbol: "£"  },
  { code: "CAD", label: "CAD — Canadian Dollar",     symbol: "CA$"},
  { code: "AUD", label: "AUD — Australian Dollar",   symbol: "A$" },
  { code: "NZD", label: "NZD — New Zealand Dollar",  symbol: "NZ$"},
  { code: "CHF", label: "CHF — Swiss Franc",         symbol: "CHF"},
  { code: "JPY", label: "JPY — Japanese Yen",        symbol: "¥"  },
  { code: "CNY", label: "CNY — Chinese Yuan",        symbol: "¥"  },
  { code: "HKD", label: "HKD — Hong Kong Dollar",    symbol: "HK$"},
  { code: "SGD", label: "SGD — Singapore Dollar",    symbol: "S$" },
  { code: "INR", label: "INR — Indian Rupee",        symbol: "₹"  },
  { code: "PKR", label: "PKR — Pakistani Rupee",     symbol: "₨"  },
  { code: "BDT", label: "BDT — Bangladeshi Taka",    symbol: "৳"  },
  { code: "LKR", label: "LKR — Sri Lankan Rupee",    symbol: "₨"  },
  { code: "NPR", label: "NPR — Nepalese Rupee",      symbol: "₨"  },
  { code: "MYR", label: "MYR — Malaysian Ringgit",   symbol: "RM" },
  { code: "IDR", label: "IDR — Indonesian Rupiah",   symbol: "Rp" },
  { code: "PHP", label: "PHP — Philippine Peso",     symbol: "₱"  },
  { code: "THB", label: "THB — Thai Baht",           symbol: "฿"  },
  { code: "VND", label: "VND — Vietnamese Dong",     symbol: "₫"  },
  { code: "KRW", label: "KRW — South Korean Won",    symbol: "₩"  },
  { code: "AED", label: "AED — UAE Dirham",          symbol: "د.إ"},
  { code: "SAR", label: "SAR — Saudi Riyal",         symbol: "﷼"  },
  { code: "QAR", label: "QAR — Qatari Riyal",        symbol: "﷼"  },
  { code: "KWD", label: "KWD — Kuwaiti Dinar",       symbol: "KD" },
  { code: "JOD", label: "JOD — Jordanian Dinar",     symbol: "JD" },
  { code: "ILS", label: "ILS — Israeli Shekel",      symbol: "₪"  },
  { code: "TRY", label: "TRY — Turkish Lira",        symbol: "₺"  },
  { code: "ZAR", label: "ZAR — South African Rand",  symbol: "R"  },
  { code: "NGN", label: "NGN — Nigerian Naira",      symbol: "₦"  },
  { code: "GHS", label: "GHS — Ghanaian Cedi",       symbol: "₵"  },
  { code: "KES", label: "KES — Kenyan Shilling",     symbol: "KSh"},
  { code: "SLL", label: "SLL — Sierra Leonean Leone", symbol: "Le" },
  { code: "BZD", label: "BZD — Belize Dollar",       symbol: "BZ$"},
  { code: "MXN", label: "MXN — Mexican Peso",        symbol: "$"  },
  { code: "BRL", label: "BRL — Brazilian Real",      symbol: "R$" },
  { code: "ARS", label: "ARS — Argentine Peso",      symbol: "$"  },
  { code: "COP", label: "COP — Colombian Peso",      symbol: "$"  },
  { code: "CLP", label: "CLP — Chilean Peso",        symbol: "$"  },
  { code: "PEN", label: "PEN — Peruvian Sol",        symbol: "S/" },
  { code: "SEK", label: "SEK — Swedish Krona",       symbol: "kr" },
  { code: "NOK", label: "NOK — Norwegian Krone",     symbol: "kr" },
  { code: "DKK", label: "DKK — Danish Krone",        symbol: "kr" },
  { code: "PLN", label: "PLN — Polish Zloty",        symbol: "zł" },
  { code: "CZK", label: "CZK — Czech Koruna",        symbol: "Kč" },
  { code: "HUF", label: "HUF — Hungarian Forint",    symbol: "Ft" },
  { code: "RON", label: "RON — Romanian Leu",        symbol: "lei"},
  { code: "BGN", label: "BGN — Bulgarian Lev",       symbol: "лв" },
  { code: "HRK", label: "HRK — Croatian Kuna",       symbol: "kn" },
  { code: "RUB", label: "RUB — Russian Ruble",       symbol: "₽"  },
  { code: "UAH", label: "UAH — Ukrainian Hryvnia",   symbol: "₴"  },
];

// Avatar background/text colors cycling by index
export const AVATAR_COLORS = [
  { bg: "#ede9fe", text: "#7c3aed" },
  { bg: "#d1fae5", text: "#059669" },
  { bg: "#ffedd5", text: "#ea580c" },
  { bg: "#dbeafe", text: "#1d4ed8" },
  { bg: "#fce7f3", text: "#be185d" },
  { bg: "#f0fdf4", text: "#15803d" },
  { bg: "#fff7ed", text: "#c2410c" },
  { bg: "#eff6ff", text: "#1e40af" },
];

export const BUSSINESS_AVATAR_COLORS = [
  "#2563eb", "#7c3aed", "#059669", "#ea580c",
  "#be185d", "#0891b2", "#65a30d", "#d97706",
];

export function getAvatarColor(index) {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}

export function getBusinessAvatarColor(index) {
  return BUSSINESS_AVATAR_COLORS[index % BUSSINESS_AVATAR_COLORS.length];
}