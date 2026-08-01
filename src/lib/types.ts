export type ProductCategory =
  | "corseteria"
  | "lenceria"
  | "sport"
  | "ninos"
  | "hombres"
  | "sin-clasificar";

export type PriceStatus = "pending" | "calculated" | "confirmed";
export type StockStatus =
  | "unknown"
  | "available"
  | "unavailable"
  | "on-request";
export type MatchingStatus =
  | "exact"
  | "normalized"
  | "probable"
  | "ambiguous"
  | "not-found";

export interface ProductImage {
  sourcePage: number;
  sourceFile: string;
  path: string;
  type: "official-catalog";
  verified: boolean;
}

export interface ProductVariant {
  size: string | null;
  color: string | null;
  stockStatus: "unknown" | "available" | "unavailable";
}

/** Talles diferenciados por componente (ej. corpiño vs bombacha). */
export interface SizeComponent {
  component: string;
  label: string;
  sizes: string[];
}

export interface Product {
  id: string;
  slug: string;
  brandOriginal: string;
  brandNormalized: string;
  codeOriginal: string;
  codeNormalized: string;
  name: string;
  description: string;
  category: ProductCategory;
  catalogPage: number | null;
  catalogSource: string;
  priceSource: string | null;
  images: ProductImage[];
  sizes: string[];
  /** Presente cuando el catálogo diferencia talles por pieza. */
  sizeComponents?: SizeComponent[];
  colors: string[];
  /** Presentación del paquete impresa (ej. PACK X2, PACK X3), no es un color. */
  packPresentation?: string | null;
  variants: ProductVariant[];
  costWithoutTax: number | null;
  taxPercentage: number | null;
  costWithTax: number | null;
  commercialMargin: number | null;
  salePrice: number | null;
  promotionalPrice: number | null;
  priceStatus: PriceStatus;
  stockStatus: StockStatus;
  matchingStatus: MatchingStatus;
  confidence: number;
  reviewNotes: string[];
  active: boolean;
}

export interface PriceListItem {
  brandOriginal: string;
  brandNormalized: string;
  codeOriginal: string;
  codeNormalized: string;
  name: string;
  costWithoutTax: number;
  priceSource: string;
}

export interface BrandEntry {
  id: string;
  nameOriginal: string[];
  nameNormalized: string;
  aliases: string[];
  categoryHints: ProductCategory[];
}

export interface CategoryEntry {
  id: ProductCategory;
  label: string;
  pageRanges: Array<{ from: number; to: number }>;
}

export interface CartItem {
  productId: string;
  size: string | null;
  /** Selección por componente cuando aplica (corpiño, bombacha, etc.). */
  componentSizes?: Record<string, string> | null;
  color: string | null;
  quantity: number;
}

export interface PricingConfig {
  taxPercentage: number | null;
  commercialMargin: number | null;
  updatedAt: string | null;
  note: string;
  formula?: string;
  formulaExample?: string;
  promotionalPriceEnabled?: boolean;
}
