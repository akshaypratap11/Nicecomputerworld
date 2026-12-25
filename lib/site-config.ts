/**
 * Central store configuration.
 * Keep shop identity, address, and timings consistent across the site.
 */

export interface StoreTimingsEntry {
  days: string;
  hours: string;
}

export interface DayHoursWindow {
  /** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
  openMinutes: number;
  closeMinutes: number;
}

export interface NavItem {
  label: string;
  href: string;
  showChevron?: boolean;
}

export const siteConfig = {
  name: "NCworld",
  shopName: "NCworld",
  shortName: "NCW",
  tagline: "Browse models online. Hold a laptop or book a visit, then buy in store.",
  phone: "+91 63989 95988",
  phoneDisplay: "+91 63989 95988",
  phoneLink: "tel:+916398995988",
  phoneHref: "tel:+916398995988",
  whatsappNumber: "916398995988",
  whatsappLink: "https://wa.me/916398995988",
  whatsappDefaultMessage: "Hi, I would like to enquire about a laptop available at your store.",
  email: "aliasif88667@gmail.com",
  address: {
    line1: "Shop No. 4, Mewati Complex",
    line2: "Dhanoura Road, Gajraula Chopla",
    cityStatePin: "District Moradabad, Uttar Pradesh",
    country: "India",
  },
  mapUrl: "https://maps.app.goo.gl/VFvPcXGWaxP8VGux9",
  timings: [
    { days: "Mon – Sat", hours: "10:30 AM – 8:30 PM" },
    { days: "Sunday", hours: "11:00 AM – 6:00 PM" },
  ] satisfies StoreTimingsEntry[],
  /** Structured IST (Asia/Kolkata) hours used by visit booking validation. */
  hoursByDay: {
    0: { openMinutes: 11 * 60, closeMinutes: 18 * 60 }, // Sunday 11:00–18:00
    1: { openMinutes: 10 * 60 + 30, closeMinutes: 20 * 60 + 30 }, // Mon 10:30–20:30
    2: { openMinutes: 10 * 60 + 30, closeMinutes: 20 * 60 + 30 }, // Tue
    3: { openMinutes: 10 * 60 + 30, closeMinutes: 20 * 60 + 30 }, // Wed
    4: { openMinutes: 10 * 60 + 30, closeMinutes: 20 * 60 + 30 }, // Thu
    5: { openMinutes: 10 * 60 + 30, closeMinutes: 20 * 60 + 30 }, // Fri
    6: { openMinutes: 10 * 60 + 30, closeMinutes: 20 * 60 + 30 }, // Sat
  } satisfies Record<number, DayHoursWindow>,
  navItems: [
    { label: "Laptops", href: "/laptops" },
    { label: "Computers", href: "/computers" },
    { label: "LED TVs & Monitors", href: "/led" },
    { label: "Accessories", href: "/laptops" },
    { label: "Deals", href: "/laptops?availability=in_stock", showChevron: false },
  ] satisfies NavItem[],
  policyLinks: [
    { label: "Hold Policy", href: "/hold-policy" },
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Visit", href: "/terms" },
  ] satisfies NavItem[],
} as const;

export function getWhatsAppUrl(message?: string): string {
  const text = encodeURIComponent(message ?? siteConfig.whatsappDefaultMessage);
  return `${siteConfig.whatsappLink}?text=${text}`;
}

export function getFormattedAddress(): string {
  const { line1, line2, cityStatePin } = siteConfig.address;
  return `${line1}, ${line2}, ${cityStatePin}`;
}
