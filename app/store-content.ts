export type CopyBlock = {key: string; sort_order: number; title_ar: string; title_en: string; body_ar: string; body_en: string};
export type HomeSection = {
  key: string; visible: boolean; sort_order: number;
  eyebrow_ar: string; eyebrow_en: string; title_ar: string; title_en: string; body_ar: string; body_en: string;
  cta_ar: string; cta_en: string; cta_target: string;
  secondary_cta_ar: string; secondary_cta_en: string; secondary_cta_target: string;
  aside_title_ar: string; aside_title_en: string; aside_body_ar: string; aside_body_en: string;
  blocks: CopyBlock[];
};
export type ContentPage = {
  key: string;
  eyebrow_ar: string; eyebrow_en: string; title_ar: string; title_en: string; body_ar: string; body_en: string;
  intro_title_ar: string; intro_title_en: string; intro_body_ar: string; intro_body_en: string;
  cta_ar: string; cta_en: string;
  faq_eyebrow_ar: string; faq_eyebrow_en: string; faq_title_ar: string; faq_title_en: string;
  faq_intro_ar: string; faq_intro_en: string;
  blocks: CopyBlock[];
};
export type FaqItem = {id: number; question_ar: string; question_en: string; answer_ar: string; answer_en: string; sort_order: number; is_active: boolean};
export type SocialLink = {id: number; name: string; url: string; sort_order: number; is_active: boolean};
export type StoreTheme = {
  primary: string;
  dark: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
};
export const DEFAULT_STORE_THEME: StoreTheme = {
  primary: '#b41f71',
  dark: '#2d2730',
  accent: '#9a6e36',
  background: '#ffffff',
  surface: '#f5f3ed',
  text: '#263238',
};
export const THEME_PRESETS: {id: string; ar: string; en: string; colors: StoreTheme}[] = [
  {id: 'classic', ar: 'الغرابلي الكلاسيكي', en: 'Algharabli Classic', colors: DEFAULT_STORE_THEME},
  {id: 'royal', ar: 'أزرق ملكي', en: 'Royal Navy', colors: {primary: '#1d4ed8', dark: '#0f172a', accent: '#b45309', background: '#ffffff', surface: '#eff6ff', text: '#1e293b'}},
  {id: 'emerald', ar: 'أخضر زمردي', en: 'Emerald Trade', colors: {primary: '#047857', dark: '#11221c', accent: '#b4822c', background: '#ffffff', surface: '#ecfdf5', text: '#1f2937'}},
  {id: 'charcoal', ar: 'فحمي وذهبي', en: 'Charcoal & Gold', colors: {primary: '#b45309', dark: '#18181b', accent: '#d97706', background: '#ffffff', surface: '#fafaf9', text: '#27272a'}},
  {id: 'burgundy', ar: 'عنابي دافئ', en: 'Warm Burgundy', colors: {primary: '#881337', dark: '#27181f', accent: '#a16207', background: '#ffffff', surface: '#fff1f2', text: '#292524'}},
];
const THEME_STORAGE_KEY = 'algharabli-theme-colors';
export function loadCachedStoreTheme(): Partial<StoreTheme> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<StoreTheme>) : null;
  } catch {
    return null;
  }
}
export function applyStoreTheme(theme?: Partial<StoreTheme> | null, persist = true) {
  if (typeof document === 'undefined') return;
  const merged: StoreTheme = {
    primary: /^#[0-9a-fA-F]{6}$/.test(theme?.primary || '') ? theme!.primary! : DEFAULT_STORE_THEME.primary,
    dark: /^#[0-9a-fA-F]{6}$/.test(theme?.dark || '') ? theme!.dark! : DEFAULT_STORE_THEME.dark,
    accent: /^#[0-9a-fA-F]{6}$/.test(theme?.accent || '') ? theme!.accent! : DEFAULT_STORE_THEME.accent,
    background: /^#[0-9a-fA-F]{6}$/.test(theme?.background || '') ? theme!.background! : DEFAULT_STORE_THEME.background,
    surface: /^#[0-9a-fA-F]{6}$/.test(theme?.surface || '') ? theme!.surface! : DEFAULT_STORE_THEME.surface,
    text: /^#[0-9a-fA-F]{6}$/.test(theme?.text || '') ? theme!.text! : DEFAULT_STORE_THEME.text,
  };
  const root = document.documentElement.style;
  root.setProperty('--store-primary', merged.primary);
  root.setProperty('--store-primary-hover', `color-mix(in srgb, ${merged.primary} 82%, #000)`);
  root.setProperty('--store-primary-soft', `color-mix(in srgb, ${merged.primary} 11%, #fff)`);
  root.setProperty('--store-primary-ring', `color-mix(in srgb, ${merged.primary} 15%, transparent)`);
  root.setProperty('--store-dark', merged.dark);
  root.setProperty('--store-accent', merged.accent);
  root.setProperty('--store-bg', merged.background);
  root.setProperty('--store-surface', merged.surface);
  root.setProperty('--store-text', merged.text);
  root.setProperty('--primary', merged.primary);
  root.setProperty('--ring', merged.primary);
  root.setProperty('--accent', `color-mix(in srgb, ${merged.primary} 11%, #fff)`);
  root.setProperty('--accent-foreground', merged.primary);
  root.setProperty('--sidebar-primary', merged.primary);
  root.setProperty('--sidebar-ring', merged.primary);
  root.setProperty('--sidebar-accent-foreground', merged.primary);
  root.setProperty('--background', merged.background);
  root.setProperty('--foreground', merged.text);
  if (persist) {
    try {localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(merged));} catch {}
  }
}
export type StoreContent = {
  company_whatsapp_number: string;
  brand: {name_ar: string; name_en: string; tagline_ar: string; tagline_en: string; header_caption_ar: string; header_caption_en: string; logo: string; logo_alt_ar: string; logo_alt_en: string; favicon: string};
  contact: {phone: string; whatsapp: string; email: string; address_ar: string; address_en: string; instagram_url: string; facebook_url: string};
  social_links: SocialLink[];
  seo: {title_ar: string; title_en: string; description_ar: string; description_en: string; image: string};
  hero: {video: string; video_url: string; poster: string};
  footer: {explore_ar: string; explore_en: string; account_ar: string; account_en: string; copyright_ar: string; copyright_en: string; note_ar: string; note_en: string; place_ar: string; place_en: string};
  nav: Record<string, string>;
  theme?: StoreTheme;
  sections: HomeSection[];
  pages: ContentPage[];
  faqs: FaqItem[];
};

export const CTA_TARGETS = ['', 'catalog', 'portal', 'whatsapp', 'products', 'contact', 'traders', 'export', 'info'] as const;

function visibleTitle(brand: string, seoTitle: string) {
  const name = brand.trim();
  const stored = seoTitle.trim();
  if (!name) return stored;
  const parts = stored.split('|').map(part => part.trim()).filter(Boolean);
  if (parts.length > 1) return [name, ...parts.slice(1)].join(' | ');
  if (!stored || stored === name) return name;
  return `${name} | ${stored}`;
}

export function applyDocumentMeta(content: StoreContent, english: boolean, media: (value: string) => string) {
  const title = visibleTitle(english ? content.brand.name_en : content.brand.name_ar, english ? content.seo.title_en : content.seo.title_ar);
  const description = english ? content.seo.description_en : content.seo.description_ar;
  if (title) document.title = title;
  const ensure = (selector: string, create: () => HTMLElement) => document.head.querySelector(selector) || document.head.appendChild(create());
  const descriptionTag = ensure('meta[name="description"]', () => {const tag = document.createElement('meta'); tag.setAttribute('name', 'description'); return tag;});
  descriptionTag.setAttribute('content', description || '');
  const icon = media(content.brand.favicon);
  if (icon) {
    const link = ensure('link[rel="icon"]', () => {const tag = document.createElement('link'); tag.setAttribute('rel', 'icon'); return tag;}) as HTMLLinkElement;
    link.href = icon;
  }
  const setProperty = (property: string, value: string) => {
    if (!value) return;
    const tag = ensure(`meta[property="${property}"]`, () => {const node = document.createElement('meta'); node.setAttribute('property', property); return node;});
    tag.setAttribute('content', value);
  };
  setProperty('og:title', title);
  setProperty('og:description', description);
  setProperty('og:image', media(content.seo.image));
}
