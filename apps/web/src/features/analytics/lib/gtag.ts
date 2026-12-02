/**
 * Google Analytics 4 through gtag.js, sending only what PRD §18.4 allows: no
 * personal data and no domain names. A page is reported by its path alone —
 * the query, where a search, a WHOIS lookup or a transfer carries the domain
 * typed, is cut off, from the referrer too. No Google signals and no ad
 * personalisation.
 *
 * The stream's Google tag is a Tag Manager container (GTM-NDL7CQ2R) set to
 * ignore on-page configuration, so the `config` call below is a fallback, not
 * the control. The control is the tag itself, set on 2 Dec 2026 and to be kept:
 * its parameters send_page_view false, cookie_expires 34128000,
 * allow_google_signals false, allow_ad_personalization_signals false; every
 * automatic event (history page views, scrolls, clicks, forms, video,
 * downloads) off; user-provided data off; and the stream redacting the query
 * keys q, domain, domains, name, label, query, ids, within, next and side.
 * With the history page views on, gtag sent each page's full URL itself.
 */

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

/** Google's cookies last 13 months from the last visit, not its default two years. */
export const COOKIE_SECONDS = 60 * 60 * 24 * 395

export const GTAG_SCRIPT_ID = 'google-analytics'

/** A URL as Google may see it: origin and path, no query or fragment. Empty if not a URL. */
export function cleanUrl(url: string): string {
  try {
    const { origin, pathname } = new URL(url)
    return origin === 'null' ? '' : `${origin}${pathname}`
  } catch {
    return ''
  }
}

export type Page = { location: string; title: string; referrer: string }

/** The page in the window now, cleaned. */
export function currentPage(referrer: string): Page {
  return {
    location: cleanUrl(window.location.href),
    title: document.title,
    referrer: cleanUrl(referrer),
  }
}

let loaded = false

/** Whether gtag.js was put on this document — it cannot be taken off again. */
export function isGtagLoaded(): boolean {
  return loaded
}

/** Puts gtag.js on the page once, configured to send nothing until told to. */
export function loadGtag(measurementId: string, page: Page): void {
  if (loaded) return
  loaded = true
  window.dataLayer = window.dataLayer ?? []
  window.gtag = function gtag() {
    // gtag.js reads only the Arguments object it is called with, never an array.
    // biome-ignore lint/complexity/noArguments: gtag.js requires the Arguments object.
    window.dataLayer?.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('set', pageFields(page))
  window.gtag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: COOKIE_SECONDS,
    cookie_flags: window.location.protocol === 'https:' ? 'SameSite=Lax;Secure' : 'SameSite=Lax',
  })
  const script = document.createElement('script')
  script.id = GTAG_SCRIPT_ID
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
  document.head.appendChild(script)
}

/** One page view, with the cleaned page set for every event after it too. */
export function sendPageView(page: Page): void {
  const fields = pageFields(page)
  window.gtag?.('set', fields)
  window.gtag?.('event', 'page_view', fields)
}

/** Loads the page afresh: the only way to be rid of gtag.js once it is on a document. */
export function reloadPage(): void {
  window.location.reload()
}

/** Test seam: forget that gtag.js was loaded. */
export function resetGtagForTests(): void {
  loaded = false
  delete window.gtag
  delete window.dataLayer
  document.getElementById(GTAG_SCRIPT_ID)?.remove()
}

function pageFields(page: Page) {
  return {
    page_location: page.location,
    page_title: page.title,
    page_referrer: page.referrer,
  }
}
