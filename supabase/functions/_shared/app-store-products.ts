// Courses sold inside the Tech Faculty mobile app through Apple and Google (Bill, 4 Dec 2026).
// Each product is one programme on the website's pricing (online classes). App prices are the
// website price plus 30%, rounded up to the next ₦500, so the store's share never cuts our income.
// Store product ids must match App Store Connect and Play Console exactly.
import { PLAN_NAMES, PLAN_PRICING } from "./pricing.ts";

export const APP_STORE_MARKUP = 1.3;

export const APP_STORE_PLANS = [
  "developer-pro",
  "data-wizard",
  "ai-innovator",
  "security-shield",
  "mobile-app-developer",
  "cloud-architect",
  "design-master",
  "digital-marketing-pro",
  "ai-data-training",
] as const;

export interface AppStoreProduct {
  productId: string;
  planId: string;
  planName: string;
  websitePrice: number;
  appPrice: number;
}

export const appPrice = (websitePrice: number) => Math.ceil((websitePrice * APP_STORE_MARKUP) / 500) * 500;

export const APP_STORE_PRODUCTS: AppStoreProduct[] = APP_STORE_PLANS.map((planId) => {
  const websitePrice = PLAN_PRICING[planId].minimumAmount;
  return {
    productId: `tf_programme_${planId.replace(/-/g, "_")}`,
    planId,
    planName: PLAN_NAMES[planId],
    websitePrice,
    appPrice: appPrice(websitePrice),
  };
});

export const productById = (id: string) => APP_STORE_PRODUCTS.find((p) => p.productId === id) ?? null;
