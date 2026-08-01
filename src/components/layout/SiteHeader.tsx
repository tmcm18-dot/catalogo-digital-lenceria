"use client";

import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";

export function SiteHeader() {
  const { count } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(18,13,16,0.88)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/" className="min-w-0 shrink-0">
          <p
            className="text-2xl leading-none tracking-[0.08em] text-[var(--ink)]"
            style={{ fontFamily: "var(--font-display-loaded), var(--font-display)" }}
          >
            BESOL
          </p>
          <p className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-[var(--ink-muted)]">
            Catálogo digital
          </p>
        </Link>
        <nav className="ml-auto flex items-center gap-2">
          <a
            href="#catalogo"
            className="hidden min-h-11 items-center px-3 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)] sm:inline-flex"
          >
            Revista
          </a>
          <a
            href="#productos"
            className="hidden min-h-11 items-center px-3 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)] sm:inline-flex"
          >
            Productos
          </a>
          <a
            href="#carrito"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--bg-soft)] px-4 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--accent-soft)]"
            aria-label={`Abrir carrito, ${count} artículos`}
          >
            Pedido ({count})
          </a>
        </nav>
      </div>
    </header>
  );
}
