import { whatsappLink } from '@/data/business';

/**
 * The free teardown offer (/switch, the thank-you page and the "Get my free
 * teardown" buttons).
 *
 * live: false = /switch is not built and no button mentions the teardown.
 * Set it to true once the wording is approved and someone answers new leads
 * within the promised time; the page, the buttons and the sitemap follow.
 */
export const teardown = {
  live: false,
  path: '/switch',
  buttonText: 'Get my free teardown',
  /** The one line under the button (a promise: only keep it if it is kept). */
  promise: 'Free. No obligation. Your video on WhatsApp within 24 hours.',
  whatsappMessage: 'Hi Webfluence, I want my free teardown.',

  /** Price line for the 3-Month Growth Plan, e.g. "From Rs …". Empty = none. */
  price: '',

  /** Booking page for a 20-minute call (e.g. a Google Calendar appointment
   *  page). Empty = the thank-you page does not offer a call. */
  calendarUrl: '',

  /**
   * Before-and-after results: same number of days on both sides, checked at
   * the source (Shopify or Ads Manager), and no client names.
   * Empty = the section is not shown.
   */
  results: [] as {
    business: string; // e.g. "Footwear store, Pakistan"
    metric: string; // e.g. "Sales"
    before: string;
    after: string;
    period: string; // e.g. "30 days vs the 30 days before"
  }[],
};

/** Main button used in the hero, the navbar and the closing sections. */
export const primaryCta = (fallback: { text: string; href: string }) =>
  teardown.live
    ? { text: teardown.buttonText, href: teardown.path }
    : fallback;

export const teardownWhatsapp = whatsappLink(teardown.whatsappMessage);
