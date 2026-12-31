// Single source of truth for Webfluence's business details (NAP: name,
// address, phone). The footer, the contact page and the LocalBusiness
// JSON-LD all read from here, so they stay identical to each other.
// Keep these exactly in sync with the Google Business Profile listing.

export const SITE_URL = 'https://www.webfluence.tech';

export const business = {
  name: 'Webfluence',
  legalName: 'Webfluence',
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  image: `${SITE_URL}/social-webfluence.png`,
  email: 'info@webfluence.tech',
  phone: '+92 324 4477757',
  address: {
    streetAddress: 'CCA 2, DHA Phase 6',
    addressLocality: 'Lahore',
    addressRegion: 'Punjab',
    addressCountry: 'PK',
  },
  description:
    'Webfluence is a performance marketing and software development company in Lahore, Pakistan. It runs Google and Meta ad campaigns, creates social media and video content, and builds ERP, CRM, mobile and web applications for businesses across Pakistan and internationally.',
  // Priority order (see src/data/site.ts).
  services: [
    'Performance Marketing',
    'Creative & Media Content',
    'ERP Development',
    'CRM Development',
    'Mobile App Development',
    'WhatsApp Chatbot Development',
    'Web Development',
    'SEO Services',
  ],
} as const;

/**
 * Social profiles. Shown in the footer and output as `sameAs` in the schema.
 * An empty href is simply not shown.
 */
export const socials = [
  { name: 'Instagram', href: 'https://www.instagram.com/webfluence.co/' },
  { name: 'Facebook', href: 'https://www.facebook.com/437835626069372' },
  // Paste the LinkedIn company page URL here.
  { name: 'LinkedIn', href: '' },
].filter(s => s.href);

/**
 * Website enquiries. `endpoint` is the web address that saves a lead (the n8n
 * webhook). It must answer {"ok": true} only after the lead is saved.
 *
 * Now: the n8n workflow "Website leads (webfluence.tech)", which saves each lead
 * in the Data Table Website_Leads. No alerts yet (2026-12-31).
 *
 * Empty = no server: the forms then open an email or WhatsApp with the
 * visitor's details typed in, say so, and never show the thank-you page or count a lead.
 * The address is public by design; never put a key or password here.
 */
export const leads = {
  endpoint: 'https://n8n.webfluence.tech/webhook/webfluence-website-lead',
};

/**
 * Google tools. Paste the IDs here; anything left empty is simply not output.
 * - analyticsId: GA4 Measurement ID, "G-XXXXXXXXXX"
 *   (analytics.google.com > Admin > Data streams > Web)
 * - searchConsoleVerification: only the `content` value of the
 *   <meta name="google-site-verification"> tag Search Console gives you.
 *   Not needed if you verify with a DNS record at GoDaddy instead.
 * These values are public by design (every visitor's browser sees them).
 */
export const google = {
  analyticsId: 'G-3JN1CS0DJP',
  searchConsoleVerification: '0AwYlYeLM3my63UmsmnWdkYxr0zkSjtAHWyHevMNzSY',
};

/**
 * Meta (Facebook/Instagram) Pixel. Paste the numeric Pixel ID here
 * (Meta Events Manager > Data sources > your pixel). Empty = not output.
 * Public by design, like the Google ID.
 */
export const meta = {
  pixelId: '3046646735688001',
};

/** One-line address, as shown in the footer. */
export const addressLine = `${business.address.streetAddress}, ${business.address.addressLocality}, Pakistan`;

/** E.164 phone number for tel: links and schema, e.g. +92xxxxxxxxxx. */
export const phoneE164 = business.phone.replace(/[^+\d]/g, '');

/** Message already typed when a visitor taps a WhatsApp button. */
export const whatsappMessage =
  "Hi Webfluence, I'd like to talk about growing my business.";

/**
 * WhatsApp chat link with a message typed in. Uses business.phone, so the
 * header, footer, contact page and every WhatsApp button share one number.
 */
export const whatsappLink = (message: string = whatsappMessage) =>
  `https://wa.me/${phoneE164.slice(1)}?text=${encodeURIComponent(message)}`;

/**
 * Canonical URL for a page path. The static build writes `erp.html`,
 * `index.html` etc., which Astro.url reflects, so strip those. The
 * /case-studies/* pages duplicate /work/* (the URLs the nav links to), so
 * point them at /work.
 */
export function canonicalUrl(pathname: string): string {
  let path = pathname
    .replace(/\/index\.html$/, '/')
    .replace(/\.html$/, '')
    .replace(/^\/case-studies\//, '/work/');
  if (path.length > 1) path = path.replace(/\/$/, '');
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

/** Organization + ProfessionalService (a LocalBusiness subtype) JSON-LD. */
export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': ['Organization', 'ProfessionalService'],
  '@id': `${SITE_URL}/#organization`,
  name: business.name,
  legalName: business.legalName,
  url: `${SITE_URL}/`,
  logo: business.logo,
  image: business.image,
  description: business.description,
  email: business.email,
  telephone: phoneE164,
  address: {
    '@type': 'PostalAddress',
    ...business.address,
  },
  areaServed: [
    { '@type': 'City', name: 'Lahore' },
    { '@type': 'Country', name: 'Pakistan' },
  ],
  knowsAbout: business.services,
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'sales',
    telephone: phoneE164,
    email: business.email,
    areaServed: 'PK',
    availableLanguage: ['English', 'Urdu'],
  },
  ...(socials.length ? { sameAs: socials.map(s => s.href) } : {}),
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: business.name,
  publisher: { '@id': `${SITE_URL}/#organization` },
  inLanguage: 'en',
};
