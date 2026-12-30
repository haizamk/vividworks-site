export function formatDishVariantAndNote(
  variantLabel: string | null | undefined,
  cookingNote: string | null | undefined,
): string | null;

export function mapFoodOrderModeToShippingMethod(
  orderMode: "takeaway" | "runner" | "dine_in",
): "west_my" | "pickup";

export function getFoodOrderModeLabel(orderMode: "takeaway" | "runner" | "dine_in"): string;

export function calculateFoodDiscountPercent(
  priceSen: number | null | undefined,
  compareAtSen: number | null | undefined,
): number;

export function resolveDishUnitPriceSen(
  dish: {
    price_sen: number;
    variants?: Array<{ label: string; price_sen?: number | null }> | null;
  } | null | undefined,
  variantLabel: string | null | undefined,
): number;

export function calculateFoodOrderTotals(args: {
  items: Array<{ quantity: number; unit_price_sen: number }>;
  orderMode?: "takeaway" | "runner" | "dine_in";
  runnerFeeSen?: number;
  freeRunnerMinSen?: number | null;
  couponDiscountSen?: number;
}): {
  itemCount: number;
  subtotalSen: number;
  discountSen: number;
  deliverySen: number;
  totalSen: number;
  freeRunnerQualified: boolean;
};

export function filterAndSortMenu<
  T extends {
    name?: string | null;
    description?: string | null;
    price_sen: number;
    is_featured?: boolean;
    category?: { slug?: string | null; name?: string | null } | null;
  },
>(
  dishes: T[],
  options?: {
    query?: string;
    categorySlug?: string;
    popularOnly?: boolean;
    sort?: string;
  },
): T[];

export function buildFoodWhatsAppOrderUrl(args: {
  whatsappNumber: string | null | undefined;
  storeName: string | null | undefined;
  orderNumber: string | null | undefined;
  customerName: string | null | undefined;
  orderMode?: "takeaway" | "runner" | "dine_in";
  tableNumber?: string | null;
  address?: string | null;
  items: Array<{
    name?: string;
    product_name?: string;
    variant_label?: string | null;
    cooking_note?: string | null;
    quantity: number;
    unit_price_sen: number;
  }>;
  subtotalSen: number;
  discountSen: number;
  deliverySen: number;
  totalSen: number;
}): string | null;

export function buildFoodWhatsAppInquiryUrl(
  whatsappNumber: string | null | undefined,
  storeName: string | null | undefined,
  dishName: string | null | undefined,
  variantLabel: string | null | undefined,
): string | null;
