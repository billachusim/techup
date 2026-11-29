import { businessPrice, getService } from "./services";

/**
 * Pay-to-start bundles (Bill, 29 Nov 2026): three of our services that most businesses in a
 * sector need first, one price, one Pay now. The price is the sum of the three service prices
 * (no hidden extras); FIRST20 still takes 20% off a first order at checkout.
 */
export type Bundle = { slug: string; name: string; forWho: string; summary: string; services: string[] };

export const BUNDLES: Bundle[] = [
  {
    slug: "salon-starter-pack",
    name: "Salon & Beauty Starter Pack",
    forWho: "Salons, spas, barbers, nail and lash studios, boutiques",
    summary: "Get found on Google Maps, look sharp on WhatsApp Status and show clear prices.",
    services: ["google-business-profile-setup", "whatsapp-status-videos", "menu-price-list-design"],
  },
  {
    slug: "shop-starter-pack",
    name: "Shop & Online Seller Starter Pack",
    forWho: "Shops, supermarkets, Instagram and WhatsApp sellers",
    summary: "A WhatsApp catalogue customers can order from, clean product photos and a flyer for promos.",
    services: ["whatsapp-business-catalogue-setup", "product-photo-editing", "flyer-graphic-design"],
  },
  {
    slug: "restaurant-starter-pack",
    name: "Restaurant & Food Starter Pack",
    forWho: "Restaurants, eateries, bakeries, caterers, lounges",
    summary: "A menu people want to order from, a Google listing with photos and short videos for Status.",
    services: ["menu-price-list-design", "google-business-profile-setup", "whatsapp-status-videos"],
  },
  {
    slug: "school-starter-pack",
    name: "School Starter Pack",
    forWho: "Nursery, primary and secondary schools, tutorial centres",
    summary: "Be found by parents on Google, answer enquiries faster and promote admissions.",
    services: ["google-business-profile-setup", "whatsapp-ai-agent", "flyer-graphic-design"],
  },
  {
    slug: "clinic-pharmacy-starter-pack",
    name: "Clinic & Pharmacy Starter Pack",
    forWho: "Clinics, pharmacies, labs and wellness centres",
    summary: "A trusted Google listing, a WhatsApp catalogue for products and safe backups of your records.",
    services: ["google-business-profile-setup", "whatsapp-business-catalogue-setup", "data-backup-setup"],
  },
];

export const bundleServices = (b: Bundle) => b.services.map((s) => getService(s)!).filter(Boolean);
export const bundlePrice = (b: Bundle) => bundleServices(b).reduce((sum, s) => sum + businessPrice(s), 0);
export const getBundle = (slug: string) => BUNDLES.find((b) => b.slug === slug);
