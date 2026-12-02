import { describe, expect, it } from 'vitest'
import { ANALYTICS_PATTERN, isAnalyticsPath } from '../lib/paths'

const PUBLIC = [
  '/',
  '/pricing',
  '/search',
  '/search/bulk',
  '/domains',
  '/domains/com',
  '/legal/privacy',
  '/help',
  '/whois',
  '/transfer',
  '/ai-assistants',
]

// SEC-15: no third-party script on checkout — nor anywhere a customer works.
const PRIVATE = [
  '/cart',
  '/cart/add',
  '/app',
  '/app/checkout',
  '/app/domains',
  '/admin',
  '/sign-in',
  '/sign-up',
  '/verify',
  '/reset-password',
  '/auth/callback',
  '/mcp',
  '/api/health',
  '/pricingx',
  '/searching',
]

describe('Google Analytics runs on the public pages only (SEC-15, §18.4)', () => {
  it('allows the public pages and the pages below them', () => {
    for (const path of PUBLIC) expect(isAnalyticsPath(path), path).toBe(true)
  })

  it('never allows the cart, checkout, account, sign-in, admin or API', () => {
    for (const path of PRIVATE) expect(isAnalyticsPath(path), path).toBe(false)
  })

  it('gives next.config.ts a pattern that agrees with the list, page for page', () => {
    const pattern = new RegExp(`^/${ANALYTICS_PATTERN}$`)
    const matchesConfig = (path: string) => path === '/' || pattern.test(path)
    for (const path of [...PUBLIC, ...PRIVATE]) {
      expect(matchesConfig(path), path).toBe(isAnalyticsPath(path))
    }
  })
})
