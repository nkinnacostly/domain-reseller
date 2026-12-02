/**
 * The site's Content Security Policy (PRD SEC-15). Scripts, styles and fonts
 * come only from this site; the browser talks only to this site and our
 * Supabase project. So an injected script could neither load code from
 * elsewhere nor send anything it read to another host. Payment happens on
 * Flutterwave's own page, reached by navigation, so none of its code runs here.
 *
 * `'unsafe-inline'` stays for scripts because Next's bootstrap is inline and
 * this site has no nonce plumbing; the other directives still hold. Dev adds
 * `'unsafe-eval'` for React's tooling.
 *
 * The one outside origin is Cloudflare Turnstile (SEC-9): its script and the
 * challenge frame it draws, on the forms that send email and when a search
 * asks for a check (components/common/turnstile.tsx). It talks to Cloudflare
 * from inside its own frame, so connect-src does not change.
 *
 * Google Analytics, while it is switched on (NEXT_PUBLIC_GA_MEASUREMENT_ID),
 * adds Google's hosts on the public pages alone (features/analytics/lib/
 * paths.ts) — the hosts Google's own CSP guide for GA4 lists. Its script
 * loads only after a visitor allows it, and every other page keeps the policy
 * below, so the cart, checkout and account never allow it.
 *
 * One copy for two senders: `next.config.ts` puts it on every path but
 * `/admin`, and the proxy puts it on a stranger's 404 at `/admin`, so that
 * answer carries exactly the headers any other 404 does (ADMIN-SPEC D9).
 * Plain TypeScript with no imports: next.config.ts loads it.
 */

export const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com'

/** Google Analytics 4's hosts, per directive (Google's "Use a content security policy" guide). */
export const GOOGLE_ANALYTICS_SOURCES = {
  script: 'https://*.googletagmanager.com',
  img: 'https://*.google-analytics.com https://*.googletagmanager.com',
  connect:
    'https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com',
} as const

/** Our Supabase project's host, from its URL; a wildcard if the URL is missing or bad. */
export function supabaseHostOf(url: string | undefined): string {
  try {
    return new URL(url ?? '').host
  } catch {
    return '*.supabase.co'
  }
}

export function siteCsp(options: {
  supabaseHost: string
  development: boolean
  /** The public pages while Google Analytics is on; never the cart, checkout or account. */
  analytics?: boolean
}): string {
  const supabase = options.supabaseHost
  const google = (directive: keyof typeof GOOGLE_ANALYTICS_SOURCES) =>
    options.analytics ? ` ${GOOGLE_ANALYTICS_SOURCES[directive]}` : ''
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${TURNSTILE_ORIGIN}${google('script')}${options.development ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${google('img')}`,
    "font-src 'self' data:",
    `connect-src 'self' https://${supabase} wss://${supabase}${google('connect')}`,
    `frame-src ${TURNSTILE_ORIGIN}`,
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    // FR-A1: "Continue with Google" is a form whose answer sends the browser to
    // Supabase Auth, which sends it on to Google — without these, a browser
    // enforcing form-action on redirects stops it.
    `form-action 'self' https://${supabase} https://accounts.google.com`,
  ].join('; ')
}
