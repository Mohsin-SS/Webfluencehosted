// "Related reading" links shown on the service, product, article and reference
// pages, so every article is linked from the pages it supports.
// Keys and values are site paths. Titles and descriptions are looked up from
// the articles/reference collections and src/data/site.ts, never typed here.

const article = (id: string) => `/support/articles/${id}`;
const reference = (id: string) => `/support/reference/${id}`;

export const related: Record<string, string[]> = {
  // Services
  '/digital-marketing': [
    '/work/adoro',
    article('google-ads-counting-fake-sales'),
    article('meta-ads-account-fixes'),
  ],
  '/creative': [
    article('social-media-content-plan'),
    article('meta-ads-account-fixes'),
    '/digital-marketing',
  ],
  '/seo': [
    '/work/latch',
    reference('website-tracking-checklist'),
    '/web-development',
  ],
  '/erp': [
    article('custom-erp-or-off-the-shelf'),
    reference('software-project-checklist'),
    '/crm',
  ],
  '/crm': [
    '/work/times-consultant',
    article('whatsapp-leads-crm'),
    '/products/education-crm',
  ],
  '/mobile-app': [
    reference('software-project-checklist'),
    article('custom-erp-or-off-the-shelf'),
    '/web-development',
  ],
  '/whatsapp-chatbot': [
    '/work/times-consultant',
    article('whatsapp-leads-crm'),
    '/crm',
  ],
  '/web-development': [
    '/work/zelvior',
    '/work/carology',
    reference('software-project-checklist'),
  ],
  // Products
  '/products/education-crm': [
    '/work/times-consultant',
    article('whatsapp-leads-crm'),
    '/whatsapp-chatbot',
  ],
  '/products/construction-price-estimator': [
    article('custom-erp-or-off-the-shelf'),
    reference('software-project-checklist'),
    '/erp',
  ],
  // Articles
  [article('google-ads-counting-fake-sales')]: [
    reference('website-tracking-checklist'),
    reference('performance-marketing-glossary'),
    '/digital-marketing',
  ],
  [article('meta-ads-account-fixes')]: [
    article('google-ads-counting-fake-sales'),
    article('social-media-content-plan'),
    '/work/adoro',
  ],
  [article('social-media-content-plan')]: [
    article('meta-ads-account-fixes'),
    reference('performance-marketing-glossary'),
    '/creative',
  ],
  [article('whatsapp-leads-crm')]: [
    '/work/times-consultant',
    article('custom-erp-or-off-the-shelf'),
    '/crm',
  ],
  [article('custom-erp-or-off-the-shelf')]: [
    reference('software-project-checklist'),
    article('whatsapp-leads-crm'),
    '/erp',
  ],
  // Reference
  [reference('performance-marketing-glossary')]: [
    article('google-ads-counting-fake-sales'),
    reference('website-tracking-checklist'),
    '/digital-marketing',
  ],
  [reference('website-tracking-checklist')]: [
    article('google-ads-counting-fake-sales'),
    reference('performance-marketing-glossary'),
    '/seo',
  ],
  [reference('software-project-checklist')]: [
    article('custom-erp-or-off-the-shelf'),
    '/web-development',
    '/mobile-app',
  ],
};
