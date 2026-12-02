/**
 * Where Google Analytics may run: the public pages that describe the product,
 * and nothing a customer works in. Never the cart, checkout, account, sign-in
 * or admin pages (SEC-15: no third-party scripts on checkout), so Google's
 * script is never on a page holding a payment, an account or a contact record.
 *
 * Plain TypeScript with no imports: next.config.ts loads it, to open the
 * content security policy to Google on these pages and no others.
 */
export const ANALYTICS_PATHS = [
  '/',
  '/about',
  '/abuse',
  '/ai-assistants',
  '/contact',
  '/domains',
  '/help',
  '/ideas',
  '/legal',
  '/pricing',
  '/search',
  '/ssl',
  '/status',
  '/transfer',
  '/whois',
] as const

/** A public page, or a page below one (`/domains/com`, `/legal/privacy`). */
export function isAnalyticsPath(pathname: string): boolean {
  return ANALYTICS_PATHS.some((path) =>
    path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`),
  )
}

/** The pattern after the leading `/` that matches the same pages but the home page. */
export const ANALYTICS_PATTERN = `(?:${ANALYTICS_PATHS.filter((path) => path !== '/')
  .map((path) => path.slice(1))
  .join('|')})(?:/.*)?`

/** The same pages as next.config.ts `source` patterns (path-to-regexp). */
export const ANALYTICS_SOURCES = ['/', `/:path(${ANALYTICS_PATTERN})`]
