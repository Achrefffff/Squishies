import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";

import type { ProductCardData } from "~/components/ProductCard";
import { shopifyImageUrl } from "~/lib/image";
import { formatPrice } from "~/lib/money";

const SNOWFLAKES = [
  { left: "10%", size: 5, dur: "3.1s", delay: "0s" },
  { left: "28%", size: 4, dur: "2.7s", delay: "1.1s" },
  { left: "54%", size: 5, dur: "3.5s", delay: "0.6s" },
  { left: "76%", size: 4, dur: "2.9s", delay: "1.7s" },
  { left: "90%", size: 5, dur: "3.3s", delay: "0.3s" },
] as const;

const AWNING_STRIPES = [
  "#FF7EB3",
  "#FFFDF9",
  "#FFB3D4",
  "#FFFDF9",
  "#FF7EB3",
  "#FFFDF9",
  "#FFB3D4",
  "#FFFDF9",
  "#FF7EB3",
  "#FFFDF9",
  "#FFB3D4",
  "#FFFDF9",
] as const;

function getAnimatedPreviewUrl(product: ProductCardData): string | null {
  const gif = product.images.nodes.find((img) => img.url.toLowerCase().includes(".gif"));
  if (gif) return gif.url;
  return product.featuredImage?.url ?? product.images.nodes[0]?.url ?? null;
}

function getCapsuleTag(tags: readonly string[]): string {
  const lower = tags.map((t) => t.toLowerCase());
  if (lower.some((t) => t.includes("noël") || t.includes("avent"))) return "Édition Noël";
  if (lower.some((t) => t === "xxl")) return "Format XXL";
  if (lower.some((t) => t.includes("crispy") || t.includes("crackle"))) return "Craquant Crispy";
  if (lower.some((t) => t.includes("paillet"))) return "Pailleté";
  if (lower.some((t) => t.includes("animaux"))) return "Animal Kawaii";
  return "Squishy Sensoriel";
}

function AdventChristmasButton({
  to,
  priceLabel,
  className,
}: {
  to: string;
  priceLabel: string;
  className: string;
}) {
  return (
    <Link
      to={to}
      className={`advent-xmas-btn rounded-button squish-press focus-visible:outline-surface inline-flex items-center justify-center gap-2 px-5 font-bold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
    >
      <span
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        aria-hidden="true"
      >
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake.left}
            className="xmas-flake rounded-full bg-white/90"
            style={
              {
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                "--flake-dur": flake.dur,
                "--flake-delay": flake.delay,
              } as CSSProperties
            }
          />
        ))}
      </span>

      <svg
        viewBox="0 0 24 24"
        className="xmas-star relative z-10 size-4 shrink-0 text-[#FFE066]"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2l2.1 6.2L20.5 10l-6.4 1.8L12 18l-2.1-6.2L3.5 10l6.4-1.8L12 2z" />
      </svg>

      <span className="relative z-10">Calendrier de l&apos;Avent · {priceLabel}</span>

      <svg
        viewBox="0 0 24 24"
        className="xmas-star relative z-10 size-3.5 shrink-0 text-[#FFE066]"
        style={{ animationDelay: "0.9s" }}
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2l2.1 6.2L20.5 10l-6.4 1.8L12 18l-2.1-6.2L3.5 10l6.4-1.8L12 2z" />
      </svg>
    </Link>
  );
}

function KawaiiAwning() {
  return (
    <div
      className="pointer-events-none relative flex h-5 w-full overflow-hidden border-b border-[#FFC2DB]/70 sm:h-6"
      aria-hidden="true"
    >
      {AWNING_STRIPES.map((bg, index) => (
        <span
          key={index}
          className="h-full flex-1 rounded-b-full shadow-[inset_0_-3px_0_rgba(232,74,127,0.12)]"
          style={{ backgroundColor: bg }}
        />
      ))}
    </div>
  );
}

export function HomeHero({
  products,
  spotlightProducts,
  totalCount,
}: {
  products: readonly ProductCardData[];
  spotlightProducts: readonly ProductCardData[];
  totalCount: number;
}) {
  const pool = useMemo(() => {
    const withMedia = products.filter((p) => getAnimatedPreviewUrl(p) !== null);
    if (withMedia.length > 0) return withMedia;
    return spotlightProducts;
  }, [products, spotlightProducts]);

  const adventProduct =
    products.find((p) => p.handle.includes("calendrier")) ??
    spotlightProducts.find((p) => p.handle.includes("calendrier")) ??
    null;

  // Deterministic initial index for SSR/hydration parity (prefer a non-calendar squishy first)
  const initialIndex = useMemo(() => {
    const idx = pool.findIndex((p) => !p.handle.includes("calendrier"));
    return idx >= 0 ? idx : 0;
  }, [pool]);

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isSpinning, setIsSpinning] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const [drawCount, setDrawCount] = useState(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const currentProduct = pool[currentIndex] ?? pool[0] ?? null;
  const previewUrl = currentProduct ? getAnimatedPreviewUrl(currentProduct) : null;

  const handleDrawSquishy = () => {
    if (pool.length <= 1 || isSpinning) return;

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let finalIndex = Math.floor(Math.random() * pool.length);
    if (finalIndex === currentIndex) {
      finalIndex = (currentIndex + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
    }

    if (reducedMotion) {
      setCurrentIndex(finalIndex);
      setDrawCount((c) => c + 1);
      setPopKey((k) => k + 1);
      return;
    }

    setIsSpinning(true);
    const steps = 6;
    const stepDelay = 75;

    for (let step = 0; step < steps; step++) {
      const timerId = window.setTimeout(() => {
        if (step < steps - 1) {
          const randomStepIdx = Math.floor(Math.random() * pool.length);
          setCurrentIndex(randomStepIdx);
        } else {
          setCurrentIndex(finalIndex);
          setIsSpinning(false);
          setDrawCount((c) => c + 1);
          setPopKey((k) => k + 1);
        }
      }, step * stepDelay);
      timersRef.current.push(timerId);
    }
  };

  return (
    <section
      className="max-w-page px-margin mx-auto w-full pt-3 pb-4 sm:pt-5 md:pt-6"
      aria-labelledby="hero-heading"
    >
      <div className="relative overflow-hidden rounded-[2rem] border-2 border-[#FFC2DB] bg-gradient-to-br from-[#FFF3F8] via-[#FFFDF9] to-[#F3ECFF] shadow-[0_18px_38px_-22px_rgba(232,74,127,0.48),inset_0_2px_0_rgba(255,255,255,0.92)]">
        {/* Pastel Japanese candy-shop striped awning */}
        <KawaiiAwning />

        {/* Ambient pastel glows */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -left-12 size-44 rounded-full bg-[#FFAED0]/30 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-12 size-52 rounded-full bg-[#BFA3FF]/25 blur-3xl"
        />

        <div className="relative z-10 grid items-center gap-5 px-4 pt-4 pb-5 sm:px-7 sm:py-7 md:grid-cols-[1.05fr_0.95fr] md:gap-8 lg:px-11 lg:py-9">
          {/* Editorial & Conversion Column */}
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB8D4] bg-white/92 px-3 py-1 text-[11px] font-bold tracking-wide text-[#B81D58] uppercase shadow-2xs sm:text-xs">
              <span className="bg-primary inline-block size-1.5 rounded-full" aria-hidden="true" />
              Distributeur Kawaii · <span className="tabular-nums">{totalCount}</span> modèles
            </span>

            <h1
              id="hero-heading"
              className="font-heading text-on-surface mt-2.5 max-w-md text-[1.65rem] leading-[1.08] font-bold tracking-tight sm:text-4xl lg:text-[2.75rem]"
            >
              Des squishies trop mignons à presser sans modération !
            </h1>

            <p className="text-on-surface-secondary mt-2.5 hidden max-w-md text-sm leading-relaxed sm:block lg:text-base">
              Moelleux, pailletés, craquants <em>crispy</em> ou format XXL : teste le distributeur
              et pioche ton prochain coup de cœur sensoriel.
            </p>

            {/* Desktop CTAs (on mobile, CTAs sit cleanly right below the Gachapon machine) */}
            <div className="mt-6 hidden flex-wrap items-center gap-3 md:flex">
              <a
                href="#catalogue"
                className="rounded-button button-primary squish-press focus-visible:outline-accent inline-flex h-12 items-center justify-center gap-2 px-6 text-sm font-bold no-underline shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span>Découvrir les squishies</span>
                <span aria-hidden="true">↓</span>
              </a>

              {adventProduct ? (
                <AdventChristmasButton
                  to={`/products/${adventProduct.handle}`}
                  priceLabel={formatPrice(adventProduct.priceRange.minVariantPrice)}
                  className="h-12 text-sm"
                />
              ) : null}
            </div>
          </div>

          {/* Kawaii Gachapon Capsule Machine Showcase */}
          <div className="mx-auto w-full max-w-[340px] sm:max-w-[370px] md:max-w-[390px]">
            <div className="relative rounded-[1.85rem] border-2 border-[#FFB8D4] bg-white/95 p-3 shadow-[0_14px_28px_-16px_rgba(232,74,127,0.42),inset_0_2px_0_rgba(255,255,255,1)] sm:p-4">
              {/* Top machine bar with capsule counter */}
              <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-[#FF6B9D]" />
                  <span className="size-2.5 rounded-full bg-[#FFD166]" />
                  <span className="size-2.5 rounded-full bg-[#6EE7B7]" />
                </div>
                <span className="rounded-full bg-[#FFF0F6] px-2.5 py-0.5 text-[11px] font-bold text-[#B81D58] tabular-nums">
                  {drawCount > 0
                    ? `Pioche #${drawCount} · Capsule ${currentIndex + 1}/${pool.length}`
                    : `Capsule ${currentIndex + 1}/${pool.length}`}
                </span>
              </div>

              {/* Glass display window */}
              {currentProduct && previewUrl ? (
                <div className="relative overflow-hidden rounded-[1.35rem] border-2 border-[#FFE0EC] bg-gradient-to-b from-[#FFF8FB] to-[#FFF2F7]">
                  {/* Subtle glass reflection sheen */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-8 -left-8 z-20 h-28 w-44 -rotate-12 bg-gradient-to-b from-white/55 to-transparent blur-[1px]"
                  />

                  {/* Sensory tag badge */}
                  <span className="pointer-events-none absolute top-2.5 left-2.5 z-20 rounded-full border border-white/80 bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#23192D] shadow-2xs backdrop-blur-xs">
                    {getCapsuleTag(currentProduct.tags)}
                  </span>

                  <Link
                    to={`/products/${currentProduct.handle}`}
                    className="relative block aspect-square w-full overflow-hidden focus-visible:outline-none"
                    aria-label={`Voir ${currentProduct.title}`}
                  >
                    <img
                      key={`${currentProduct.id}-${popKey}`}
                      src={shopifyImageUrl(previewUrl, { width: 540 })}
                      alt={currentProduct.featuredImage?.altText ?? currentProduct.title}
                      width={540}
                      height={540}
                      loading="eager"
                      fetchPriority="high"
                      decoding="async"
                      className={`h-full w-full object-cover ${
                        isSpinning
                          ? "gacha-spin-shake scale-[0.96] opacity-90"
                          : popKey > 0
                            ? "gacha-pop"
                            : ""
                      }`}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_26px_rgba(255,248,251,0.65)]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#FFF8FB]/95 via-[#FFF8FB]/35 to-transparent"
                    />
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 320 24"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-4 w-full sm:h-5"
                    >
                      <path
                        d="M0 9 Q85 20 165 12 T320 10 L320 24 L0 24 Z"
                        fill="#FFE6F0"
                        fillOpacity="0.9"
                      />
                      <path
                        d="M0 13 Q95 23 185 15 T320 14 L320 24 L0 24 Z"
                        fill="#FFF8FB"
                      />
                    </svg>
                  </Link>
                </div>
              ) : null}

              {/* Dispenser tray: picked product name, price & quick link */}
              {currentProduct ? (
                <div
                  aria-live="polite"
                  className="mt-2.5 flex items-center justify-between gap-2.5 rounded-2xl border border-[#FFE0EC] bg-[#FFF8FB] px-3 py-2"
                >
                  <div className="min-w-0 flex-1 text-left">
                    <p className="font-heading text-on-surface truncate text-sm font-bold sm:text-[15px]">
                      {currentProduct.title}
                    </p>
                    <p className="text-primary text-xs font-extrabold tabular-nums sm:text-sm">
                      {formatPrice(currentProduct.priceRange.minVariantPrice)}
                    </p>
                  </div>

                  <Link
                    to={`/products/${currentProduct.handle}`}
                    className="squish-press focus-visible:outline-accent inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border border-[#FFB8D4] bg-white px-3.5 text-xs font-bold text-[#B81D58] no-underline shadow-2xs hover:bg-[#FFF0F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    Voir →
                  </Link>
                </div>
              ) : null}

              {/* Tactile Gachapon Pull Button */}
              <button
                type="button"
                onClick={handleDrawSquishy}
                disabled={isSpinning || pool.length <= 1}
                className="gacha-btn squish-press focus-visible:outline-accent mt-2.5 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm font-extrabold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-90"
              >
                <span
                  aria-hidden="true"
                  className={`inline-block text-base ${isSpinning ? "animate-spin" : ""}`}
                >
                  🎲
                </span>
                <span>{isSpinning ? "La capsule tourne..." : "Pioche un squishy !"}</span>
              </button>
            </div>
          </div>

          {/* Mobile-only Conversion CTAs below the Gachapon machine */}
          <div className="flex flex-col gap-2 md:hidden">
            <a
              href="#catalogue"
              className="rounded-button button-primary squish-press focus-visible:outline-accent inline-flex h-12 w-full items-center justify-center gap-2 px-5 text-sm font-bold no-underline shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span>Voir les {totalCount} squishies</span>
              <span aria-hidden="true">↓</span>
            </a>

            {adventProduct ? (
              <AdventChristmasButton
                to={`/products/${adventProduct.handle}`}
                priceLabel={formatPrice(adventProduct.priceRange.minVariantPrice)}
                className="h-11 w-full text-xs"
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
