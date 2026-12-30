export function calculateDiscountPercent(
  priceSen: number | null | undefined,
  compareAtSen: number | null | undefined,
): number;

export function resolveUnitPriceSen(
  product: { price_sen: number; variants?: Array<{ label: string; price_sen?: number | null }> | null } | null | undefined,
  variantLabel: string | null | undefined,
): number;

export function calculateShippingFeeSen(args: {
  subtotalSen: number;
  shippingMethod?: string;
  shippingConfig?: {
    west_my_sen?: number;
    east_my_sen?: number;
    free_shipping_min_sen?: number | null;
    cod_fee_sen?: number;
  };
}): { shippingSen: number; freeQualified: boolean };

export function calculateCartTotals(args: {
  items: Array<{ quantity: number; unit_price_sen: number }>;
  shippingMethod?: string;
  shippingConfig?: {
    west_my_sen?: number;
    east_my_sen?: number;
    free_shipping_min_sen?: number | null;
    cod_fee_sen?: number;
  };
  couponDiscountSen?: number;
}): {
  itemCount: number;
  subtotalSen: number;
  discountSen: number;
  shippingSen: number;
  totalSen: number;
  freeQualified: boolean;
};

export function filterAndSortProducts<
  T extends {
    name?: string | null;
    description?: string | null;
    price_sen: number;
    is_featured?: boolean;
    category?: { slug?: string | null; name?: string | null } | null;
  },
>(
  products: T[],
  options?: {
    query?: string;
    categorySlug?: string;
    featuredOnly?: boolean;
    sort?: string;
  },
): T[];

export function buildWhatsAppProductInquiryUrl(
  whatsappNumber: string | null | undefined,
  storeName: string | null | undefined,
  productName: string | null | undefined,
  variantLabel: string | null | undefined,
): string | null;
