export type Lang = "en" | "ar";
export const isLang = (v: string): v is Lang => v === "en" || v === "ar";

export const BLOCK_TYPES = ["hero", "gallery", "portfolio", "portfolioTeaser", "cards", "imageText", "textImage", "services", "steps", "features", "testimonials", "faq", "cta", "contact"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

/** `items` holds one entry per line: `title | text | point; point | icon` */
export type BlockText = { eyebrow: string; title: string; body: string; cta: string; items: string };
export type Block = { id: string; type: BlockType; visible: boolean; image: string; images?: string[]; en: BlockText; ar: BlockText };

export const ITEM_ICONS = [
  "home_work", "verified_user", "architecture", "event_repeat", "shield", "build", "handshake", "fact_check", "call", "assignment_turned_in",
  "photo_library", "verified", "photo_camera", "apartment", "public", "translate", "engineering", "key", "star", "payments", "support_agent",
  "description", "schedule", "home", "cleaning_services", "plumbing", "mail", "location_on", "yard",
] as const;

export type PageText = { badge: string; headline: string; body: string; cta1: string; cta2: string; seoTitle: string; seoDesc: string };
export type Page = {
  slug: string;
  titleEn: string;
  titleAr: string;
  published: boolean;
  /** Listed in the website navbar (once published). */
  nav?: boolean;
  /** Listed in the website footer unless false. */
  footer?: boolean;
  /** Hidden from search engines. */
  noindex?: boolean;
  /** Picture used when the page is shared on social media. */
  ogImage?: string;
  en: PageText;
  ar: PageText;
  blocks: Block[];
};

export type Settings = {
  logo: string;
  favicon: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  companyNo: string;
  instagram: string;
  linkedin: string;
  x: string;
  youtube: string;
  siteUrl: string;
  googleVerification: string;
  bingVerification: string;
  ogImage: string;
};

export const PERMS = ["edit", "create", "delete", "media", "inquiries", "publish", "admins"] as const;
export type Perm = (typeof PERMS)[number];
export const ROLES = ["Super Admin", "Content Editor", "Media Manager"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_PERMS: Record<Role, Perm[]> = {
  "Super Admin": ["edit", "create", "delete", "media", "inquiries", "publish", "admins"],
  "Content Editor": ["edit", "create", "delete"],
  "Media Manager": ["media"],
};
export type Admin = { id: number; name: string; email: string; role: Role; perms: Perm[]; active: boolean };

export const SERVICES = ["inspections", "maintenance", "refurbishment", "cleaning", "security", "gardening"] as const;
export type ServiceKey = (typeof SERVICES)[number];
export const SERVICE_LABELS: Record<ServiceKey, Record<Lang, string>> = {
  inspections: { en: "Scheduled Inspections & Asset Protection", ar: "الزيارات التفقدية وحماية الأصول" },
  maintenance: { en: "Property Maintenance & Contractors", ar: "صيانة العقار وتنسيق المقاولين" },
  refurbishment: { en: "Refurbishment & Project Management", ar: "التجديد وإدارة المشاريع" },
  cleaning: { en: "Cleaning Services", ar: "خدمات التنظيف" },
  security: { en: "Security Arrangements", ar: "الترتيبات الأمنية" },
  gardening: { en: "Gardening & Outdoor Care", ar: "العناية بالحدائق والمساحات الخارجية" },
};

export type Inquiry = {
  id: number;
  lang: Lang;
  name: string;
  email: string;
  phone: string;
  service: ServiceKey;
  message: string;
  status: "pending" | "replied";
  createdAt: string;
};

export type Media = { id: number; url: string; name: string; uploaded: boolean };

export type Result<T = unknown> = ({ ok: true } & T) | { ok: false; error: ErrorCode };
export type ErrorCode = "auth" | "perm" | "invalid" | "exists" | "inUse" | "file" | "rate" | "credentials" | "self" | "pdf";
