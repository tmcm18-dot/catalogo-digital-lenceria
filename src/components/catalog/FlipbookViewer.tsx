"use client";

import { useEffect, useMemo, useState } from "react";

type CatalogPagesData = {
  total: number;
  available: number[];
  pages: Array<{ page: number; path: string; thumb: string }>;
};

export function FlipbookViewer({
  catalogPages,
}: {
  catalogPages: CatalogPagesData;
}) {
  const available = useMemo(
    () => [...catalogPages.pages].sort((a, b) => a.page - b.page),
    [catalogPages.pages]
  );
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const current = available[index];

  useEffect(() => {
    setLoading(true);
  }, [index]);

  if (!current) {
    return (
      <p className="border border-[var(--line)] bg-[var(--bg-elevated)] p-6 text-sm text-[var(--ink-muted)]">
        Todavía no hay páginas renderizadas de este lote.
      </p>
    );
  }

  return (
    <div>
      <div className="relative overflow-hidden border border-[var(--line)] bg-[var(--bg-elevated)]">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[rgba(18,13,16,0.55)] text-sm text-[var(--ink)]">
            Cargando página…
          </div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={current.path}
          src={current.path}
          alt={`Página ${current.page} del catálogo INV 2026`}
          className="mx-auto max-h-[75vh] w-full object-contain transition duration-300"
          onLoad={() => setLoading(false)}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          className="min-h-11 min-w-11 border border-[var(--line)] px-4 text-sm disabled:opacity-40"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
        >
          Anterior
        </button>
        <p className="text-sm text-[var(--ink-muted)]">
          Página {current.page} · lote {available[0]?.page}–{available.at(-1)?.page}
        </p>
        <button
          type="button"
          className="min-h-11 min-w-11 border border-[var(--line)] px-4 text-sm disabled:opacity-40"
          onClick={() => setIndex((i) => Math.min(available.length - 1, i + 1))}
          disabled={index >= available.length - 1}
        >
          Siguiente
        </button>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {available.map((page, i) => (
          <button
            key={page.page}
            type="button"
            onClick={() => setIndex(i)}
            className={`relative h-20 w-14 shrink-0 overflow-hidden border ${
              i === index
                ? "border-[var(--accent-soft)]"
                : "border-[var(--line)] opacity-80 hover:opacity-100"
            }`}
            aria-label={`Ir a página ${page.page}`}
            aria-current={i === index}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={page.thumb}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover object-top"
            />
            <span className="absolute bottom-0 inset-x-0 bg-black/55 text-center text-[10px]">
              {page.page}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
