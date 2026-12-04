import { gql, type StorefrontApi } from "@shopify/hydrogen";
import { Link } from "react-router";

import { shopifyImageSrcSet, shopifyImageUrl } from "~/lib/image";

export const COLLECTION_CARD_PRODUCT_COUNT_LIMIT = 100;

export const COLLECTION_CARD_FRAGMENT = gql(`
  fragment CollectionCard on Collection {
    handle
    title
    image {
      url
      altText
      width
      height
    }
    products(first: 1) {
      nodes {
        featuredImage {
          url
          altText
        }
      }
    }
    productCountProbe: products(first: 100) {
      nodes {
        id
      }
      pageInfo {
        hasNextPage
      }
    }
  }
`);

const COLLECTION_CARD_SHAPE_QUERY = gql(
  `query CollectionCardShape { collections(first: 1) { nodes { ...CollectionCard } } }`,
  [COLLECTION_CARD_FRAGMENT],
);

export type CollectionCardData = StorefrontApi.ResultOf<
  typeof COLLECTION_CARD_SHAPE_QUERY
>["collections"]["nodes"][number];

export type CollectionCardProps = {
  collection: CollectionCardData;
  priority?: boolean;
  productCount?: number;
  useProductImageFallback?: boolean;
};

function productCountText(collection: CollectionCardData, productCount?: number) {
  if (typeof productCount === "number") {
    return `${productCount} ${productCount <= 1 ? "squishy" : "squishies"}`;
  }

  if (collection.productCountProbe.pageInfo.hasNextPage) {
    return `${COLLECTION_CARD_PRODUCT_COUNT_LIMIT}+ squishies`;
  }

  const count = collection.productCountProbe.nodes.length;
  return `${count} ${count <= 1 ? "squishy" : "squishies"}`;
}

export function CollectionCard({
  collection,
  priority = false,
  productCount,
  useProductImageFallback = true,
}: CollectionCardProps) {
  const fallbackImage = useProductImageFallback
    ? (collection.products.nodes[0]?.featuredImage ?? null)
    : null;
  const image = collection.image ?? fallbackImage;
  const imageWidth = collection.image?.width ?? undefined;
  const imageHeight = collection.image?.height ?? undefined;

  return (
    <Link
      to={`/collections/${collection.handle}`}
      className="bg-surface-elevated border-border/80 group squishies-card-shadow squishies-card-hover focus-visible:outline-accent relative flex h-full flex-col overflow-hidden rounded-3xl border no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      aria-label={collection.title}
      data-testid="collection-card"
    >
      <div className="bg-surface-secondary relative block aspect-square overflow-hidden">
        {image ? (
          <div className="h-full w-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.05]">
            <img
              src={shopifyImageUrl(image.url, { width: 480 })}
              srcSet={shopifyImageSrcSet(image.url, [240, 360, 480, 720])}
              sizes="(max-width: 1023px) 46vw, 23vw"
              alt=""
              width={imageWidth ?? 480}
              height={imageHeight ?? 480}
              className="h-full w-full object-cover"
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              decoding="async"
            />
          </div>
        ) : null}

        {/* Soft edge & bottom melt */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(255,250,252,0.55)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white/90 via-white/35 to-transparent"
        />

        {/* Delicate double pastel wave */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 26"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-5 w-full sm:h-6"
        >
          <path
            d="M0 9 Q85 21 165 13 T320 11 L320 26 L0 26 Z"
            fill="#FFEAF3"
            fillOpacity="0.92"
          />
          <path
            d="M0 14 Q95 25 185 16 T320 15 L320 26 L0 26 Z"
            fill="var(--color-surface-elevated)"
          />
        </svg>
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-between px-3.5 pt-1.5 pb-3.5 text-left sm:px-5 sm:pt-2 sm:pb-4">
        <h3 className="font-heading text-on-surface group-hover:text-primary text-sm leading-tight font-semibold motion-safe:transition-colors sm:text-lg">
          {collection.title}
        </h3>
        <p className="text-on-surface-secondary mt-1 inline-flex items-center gap-1 text-xs font-semibold sm:text-sm">
          <span className="tabular-nums">{productCountText(collection, productCount)}</span>
          <span aria-hidden="true" className="text-primary">→</span>
        </p>
      </div>
    </Link>
  );
}
