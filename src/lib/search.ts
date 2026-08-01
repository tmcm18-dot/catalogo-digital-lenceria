import type { Product } from "@/lib/types";

export function filterProducts(
  products: Product[],
  opts: {
    query: string;
    brand: string;
    category: string;
  }
): Product[] {
  const q = opts.query.trim().toLowerCase();
  return products.filter((p) => {
    if (!p.active) return false;
    if (opts.brand && p.brandNormalized !== opts.brand) return false;
    if (opts.category && p.category !== opts.category) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.codeOriginal.toLowerCase().includes(q) ||
      p.codeNormalized.toLowerCase().includes(q) ||
      p.brandOriginal.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });
}
