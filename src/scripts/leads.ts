// Sends every form marked data-lead-form. Two modes, set by leads.endpoint in
// src/data/business.ts (passed in as data-endpoint):
//
// 1. With an endpoint: save the lead first, and only when the server answers
//    {"ok": true} count it (GA generate_lead, Meta Lead) and open the
//    thank-you page. Anything else shows an error and keeps what was typed.
// 2. Without one: open WhatsApp or an email, whichever button was pressed, with
//    the details typed in. Nothing is counted as a lead and no thank-you page opens, because nothing has reached us yet.
import { navigate } from 'astro:transitions/client';

export const LEAD_KEY = 'wf-lead';
const SOURCE_KEY = 'wf-source';
const TIMEOUT_MS = 15000;

export interface SavedLead {
  id: string;
  source: string;
  name: string;
  whatsapp: string;
}

// Works in Instagram's and Facebook's in-app browsers, private mode, etc.
export const store = {
  get(key: string) {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? 'null');
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
};

const newId = () =>
  crypto.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const cookie = (name: string) =>
  document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1] ?? '';

/** Which ad or link brought the visitor, kept until the tab is closed. */
function rememberSource() {
  const params = new URLSearchParams(location.search);
  const found: Record<string, string> = {};
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid']) {
    const value = params.get(key);
    if (value) found[key] = value.slice(0, 300);
  }
  if (Object.keys(found).length) store.set(SOURCE_KEY, { ...found, at: Date.now() });
}

/**
 * POST to the lead endpoint. Form-encoded on purpose: browsers send it without
 * a CORS preflight. True only when the server confirms the save.
 */
export async function postLead(endpoint: string, data: Record<string, string>) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      body: new URLSearchParams(data),
      signal: abort.signal,
    });
    if (!res.ok) return null;
    const answer = await res.json();
    return answer?.ok === true ? (answer as { ok: true; spam?: boolean }) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The visitor's answers as a message they can send on WhatsApp or email. */
function asText(form: HTMLFormElement) {
  const lines = [form.dataset.intro ?? ''];
  form.querySelectorAll<HTMLInputElement>('[data-label]').forEach(field => {
    const value = field.value.trim();
    if (value) lines.push(`${field.dataset.label}: ${value}`);
  });
  return lines.filter(Boolean).join('\n');
}

const whatsappUrl = (form: HTMLFormElement) =>
  `https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(asText(form))}`;

// Line breaks in a mailto: link have to be CRLF.
const mailBody = (form: HTMLFormElement) => encodeURIComponent(asText(form).replace(/\n/g, '\r\n'));
const MAIL_SUBJECT = encodeURIComponent('Website enquiry');

const mailUrl = (form: HTMLFormElement) =>
  `mailto:${form.dataset.email}?subject=${MAIL_SUBJECT}&body=${mailBody(form)}`;

/** For people who read email in the browser, where mailto: often does nothing. */
const gmailUrl = (form: HTMLFormElement) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${form.dataset.email}&su=${MAIL_SUBJECT}&body=${mailBody(form)}`;

function showNote(form: HTMLFormElement, kind: 'error' | 'opened' | 'mailed') {
  form.querySelectorAll<HTMLElement>('[data-note]').forEach(note => {
    note.hidden = note.dataset.note !== kind;
  });
  const note = form.querySelector<HTMLElement>(`[data-note="${kind}"]`);
  if (!note) return;
  const wa = note.querySelector<HTMLAnchorElement>('[data-wa]');
  if (wa) wa.href = whatsappUrl(form);
  const mail = note.querySelector<HTMLAnchorElement>('[data-mail]');
  if (mail) mail.href = mailUrl(form);
  const gmail = note.querySelector<HTMLAnchorElement>('[data-gmail]');
  if (gmail) gmail.href = gmailUrl(form);
  note.focus();
}

/** A phone number needs 10 to 15 digits; spaces, dashes and + are fine. */
function checkPhone(form: HTMLFormElement) {
  const field = form.querySelector<HTMLInputElement>('input[type="tel"]');
  if (!field) return;
  const digits = field.value.replace(/\D/g, '').length;
  const bad = field.value.trim() !== '' && (digits < 10 || digits > 15);
  field.setCustomValidity(bad ? 'Please enter your full number, for example 0300 1234567.' : '');
}

async function copyMessage(form: HTMLFormElement, button: HTMLButtonElement) {
  const idle = (button.dataset.idle ??= button.textContent ?? '');
  try {
    await navigator.clipboard.writeText(asText(form));
    button.textContent = 'copied';
  } catch {
    button.textContent = 'copying is blocked here';
  }
  setTimeout(() => (button.textContent = idle), 4000);
}

async function submit(form: HTMLFormElement, channel?: string) {
  const endpoint = form.dataset.endpoint;

  if (!endpoint && channel === 'email') {
    document.dispatchEvent(new CustomEvent('wf:email', { detail: { from: 'form' } }));
    showNote(form, 'mailed');
    location.href = mailUrl(form);
    return;
  }

  if (!endpoint) {
    const url = whatsappUrl(form);
    // Opened straight from the tap, so pop-up blockers allow it. In-app
    // browsers that still refuse get WhatsApp in this tab instead.
    const tab = window.open(url, '_blank');
    if (tab) tab.opener = null;
    document.dispatchEvent(new CustomEvent('wf:whatsapp', { detail: { from: 'form' } }));
    showNote(form, 'opened');
    if (!tab) location.href = url;
    return;
  }

  if (form.dataset.sending) return;
  form.dataset.sending = '1';
  // Kept for retries, so a lead that was saved before a timeout is not doubled.
  const id = (form.dataset.leadId ??= newId());
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const label = button.querySelector<HTMLElement>('[data-button-label]')!;
  const idle = label.textContent;
  button.setAttribute('aria-disabled', 'true');
  label.textContent = 'Sending…';

  const data: Record<string, string> = {};
  new FormData(form).forEach((value, key) => (data[key] = String(value).trim()));
  const { at, ...source } = store.get(SOURCE_KEY) ?? {};
  const answer = await postLead(endpoint, {
    ...data,
    ...source,
    type: 'lead',
    lead_id: id,
    source: form.dataset.source ?? '',
    page_url: location.origin + location.pathname,
    seconds_on_form: String(Math.round((Date.now() - Number(form.dataset.shownAt)) / 1000)),
    fbp: cookie('_fbp'),
    fbc: cookie('_fbc') || (source.fbclid ? `fb.1.${at}.${source.fbclid}` : ''),
  });

  delete form.dataset.sending;
  button.removeAttribute('aria-disabled');
  label.textContent = idle;

  if (!answer) {
    showNote(form, 'error');
    return;
  }
  delete form.dataset.leadId;
  if (!answer.spam) {
    document.dispatchEvent(new CustomEvent('wf:lead', { detail: { id, source: form.dataset.source } }));
  }
  const saved: SavedLead = {
    id,
    source: form.dataset.source ?? '',
    name: data.name ?? '',
    whatsapp: whatsappUrl(form),
  };
  store.set(LEAD_KEY, saved);
  form.reset();
  navigate('/thank-you');
}

/** Hides the floating contact buttons while the form's own send buttons are on
 *  screen, so they never cover them. */
function clearTheWay(form: HTMLFormElement) {
  const floating = document.querySelector<HTMLElement>('.wf-float');
  const send = form.querySelector('button[type="submit"]')?.parentElement;
  if (!floating || !send || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([entry]) => {
    floating.style.visibility = entry.isIntersecting ? 'hidden' : '';
  }).observe(send);
}

document.addEventListener('astro:page-load', () => {
  rememberSource();
  document.querySelectorAll<HTMLFormElement>('form[data-lead-form]').forEach(form => {
    if (form.dataset.ready) return;
    form.dataset.ready = '1';
    form.dataset.shownAt = String(Date.now());
    clearTheWay(form);
    // Pre-select the service from ?service= (used by the free-audit buttons).
    const wanted = new URLSearchParams(location.search).get('service');
    const select = form.querySelector<HTMLSelectElement>('select[name="service"]');
    if (wanted && select && [...select.options].some(o => o.value === wanted)) select.value = wanted;

    form.addEventListener('input', () => checkPhone(form));
    form.addEventListener('submit', event => {
      event.preventDefault();
      submit(form, (event.submitter as HTMLElement | null)?.dataset.channel);
    });
    const copy = form.querySelector<HTMLButtonElement>('[data-copy]');
    copy?.addEventListener('click', () => copyMessage(form, copy));
  });
});
