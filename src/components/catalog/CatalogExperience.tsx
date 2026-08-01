"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type {
  BrandEntry,
  CategoryEntry,
  PricingConfig,
  Product,
} from "@/lib/types";
import { filterProducts } from "@/lib/search";
import { formatPublicPrice, formatStock } from "@/lib/pricing";
import { FlipbookViewer } from "@/components/catalog/FlipbookViewer";
import { ProductModal } from "@/components/catalog/ProductModal";
import { CartPanel } from "@/components/cart/CartPanel";
import { useCart } from "@/components/cart/CartProvider";

type CatalogPagesData = {
  total: number;
  available: number[];
  pages: Array<{ page: number; path: string; thumb: string }>;
};

type Props = {
  products: Product[];
  brands: BrandEntry[];
  categories: CategoryEntry[];
  catalogPages: CatalogPagesData;
  pricingConfig: PricingConfig;
};

export function CatalogExperience({
  products,
  brands,
  categories,
  catalogPages,
  pricingConfig,
}: Props) {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const deferredQuery = useDeferredValue(query);
  const { count } = useCart();

  const filtered = useMemo(
    () =>
      filterProducts(products, {
        query: deferredQuery,
        brand,
        category,
      }),
    [products, deferredQuery, brand, category]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:pb-16">
      <section className="relative overflow-hidden rounded-none">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(196,92,106,0.22),_transparent_55%)]" />
        <p
          className="text-[clamp(3rem,12vw,6.5rem)] leading-[0.9] tracking-[0.06em] text-[var(--ink)]"
          style={{ fontFamily: "var(--font-display-loaded), var(--font-display)" }}
        >
          BESOL
        </p>
        <h1 className="mt-4 max-w-xl text-xl font-medium text-[var(--ink)] sm:text-2xl">
          Catálogo digital de lencería y corsetería
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
          Navegá el catálogo oficial, buscá por código o marca y armá tu pedido
          por WhatsApp. Los precios de venta se confirman al consultar.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="#productos"
            className="inline-flex min-h-12 items-center justify-center bg-[var(--accent)] px-5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98]"
          >
            Ver productos
          </a>
          <a
            href="#catalogo"
            className="inline-flex min-h-12 items-center justify-center border border-[var(--line)] px-5 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--accent-soft)]"
          >
            Abrir revista
          </a>
        </div>
        {!pricingConfig.taxPercentage && (
          <p className="mt-4 text-xs text-[var(--ink-muted)]">
            Precios públicos pendientes de IVA y margen comercial.
          </p>
        )}
      </section>

      <section id="catalogo" className="mt-14 scroll-mt-24">
        <h2
          className="text-3xl text-[var(--ink)]"
          style={{ fontFamily: "var(--font-display-loaded), var(--font-display)" }}
        >
          Revista del catálogo
        </h2>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          Páginas disponibles: {catalogPages.available.length} de{" "}
          {catalogPages.total}. Carga progresiva por lote.
        </p>
        <div className="mt-5">
          <FlipbookViewer catalogPages={catalogPages} />
        </div>
      </section>

      <section id="productos" className="mt-14 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              className="text-3xl text-[var(--ink)]"
              style={{
                fontFamily: "var(--font-display-loaded), var(--font-display)",
              }}
            >
              Productos
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              {filtered.length} resultado{filtered.length === 1 ? "" : "s"}
            </p>
          </div>
          <button
            type="button"
            className="inline-flex min-h-11 items-center border border-[var(--line)] px-4 text-sm sm:hidden"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
          >
            Filtros
          </button>
        </div>

        <div
          className={`mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] ${filtersOpen ? "grid" : "hidden sm:grid"}`}
        >
          <label className="block">
            <span className="sr-only">Buscar</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o código"
              className="min-h-12 w-full border border-[var(--line)] bg-[var(--bg-elevated)] px-4 text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
            />
          </label>
          <label className="block">
            <span className="sr-only">Marca</span>
            <select
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="min-h-12 w-full border border-[var(--line)] bg-[var(--bg-elevated)] px-3 text-[var(--ink)] sm:min-w-40"
            >
              <option value="">Todas las marcas</option>
              {brands.map((b) => (
                <option key={b.id} value={b.nameNormalized}>
                  {b.nameOriginal[0]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="sr-only">Categoría</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-12 w-full border border-[var(--line)] bg-[var(--bg-elevated)] px-3 text-[var(--ink)] sm:min-w-40"
            >
              <option value="">Todas</option>
              {categories
                .filter((c) => c.id !== "sin-clasificar")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
            </select>
          </label>
        </div>

        <ul className="mt-6 divide-y divide-[var(--line)]">
          {filtered.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => setSelected(product)}
                className="flex w-full items-stretch gap-4 py-4 text-left transition hover:bg-[rgba(255,255,255,0.03)] focus-visible:bg-[rgba(255,255,255,0.05)]"
              >
                <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-[var(--bg-soft)] sm:h-28 sm:w-24">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.images[0]?.path || "/catalog/pages/placeholder.svg"}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-soft)]">
                    {product.brandOriginal}
                  </p>
                  <p className="mt-1 truncate text-base font-medium text-[var(--ink)]">
                    {product.name}
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    Código {product.codeOriginal} · pág. {product.catalogPage}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <span>{formatPublicPrice(product)}</span>
                    <span className="text-[var(--ink-muted)]">
                      {formatStock(product.stockStatus)}
                    </span>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
        {filtered.length === 0 && (
          <p className="mt-8 text-sm text-[var(--ink-muted)]">
            No encontramos productos con esos filtros.
          </p>
        )}
      </section>

      <section id="carrito" className="mt-14 scroll-mt-24">
        <h2
          className="text-3xl text-[var(--ink)]"
          style={{ fontFamily: "var(--font-display-loaded), var(--font-display)" }}
        >
          Pedido
        </h2>
        <CartPanel products={products} />
      </section>

      {selected && (
        <ProductModal product={selected} onClose={() => setSelected(null)} />
      )}

      <a
        href="#carrito"
        className="fixed bottom-4 right-4 z-30 inline-flex min-h-12 items-center rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white shadow-lg shadow-black/30 sm:hidden"
        aria-label={`Ir al pedido, ${count} artículos`}
      >
        Pedido ({count})
      </a>
    </div>
  );
}
