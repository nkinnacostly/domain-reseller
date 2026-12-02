import { env } from '@/lib/env'

/**
 * A visitor's answer to "may we use Google Analytics?" (NDPA 2023: consent,
 * withdrawable as easily as given). Kept in the browser's own storage, like the
 * theme choice — not a cookie, and never sent to us.
 */
export type Consent = 'granted' | 'denied'

export const CONSENT_KEY = 'mdh_analytics_consent'

/** Fired on `window` whenever this tab changes the answer. */
export const CONSENT_EVENT = 'mdh:analytics-consent'

/** Google Analytics' measurement ID, or nothing while it is switched off. */
export function analyticsId(): string | undefined {
  return env.NEXT_PUBLIC_GA_MEASUREMENT_ID
}

export function readConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY)
    return value === 'granted' || value === 'denied' ? value : null
  } catch {
    // Storage blocked: ask again, and load nothing until asked.
    return null
  }
}

export function writeConsent(consent: Consent | null): void {
  try {
    if (consent) window.localStorage.setItem(CONSENT_KEY, consent)
    else window.localStorage.removeItem(CONSENT_KEY)
  } catch {
    // Storage blocked: the answer holds for this page only.
  }
  window.dispatchEvent(new CustomEvent<Consent | null>(CONSENT_EVENT, { detail: consent }))
}

/**
 * Removes Google Analytics' cookies (`_ga`, and `_ga_` plus the stream's ID)
 * when a visitor withdraws. Google sets them on the widest domain it can, so
 * each domain from the page's host upwards is tried.
 */
export function clearGoogleCookies(measurementId: string): void {
  const names = ['_ga', `_ga_${measurementId.replace(/^G-/, '')}`]
  const labels = window.location.hostname.split('.')
  const domains = [''] as string[]
  for (let start = 0; start < labels.length - 1; start++) {
    domains.push(labels.slice(start).join('.'))
  }
  for (const name of names) {
    for (const domain of domains) {
      // biome-ignore lint/suspicious/noDocumentCookie: expiring Google's cookies needs the raw setter, as it set them.
      document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ''}`
    }
  }
}
