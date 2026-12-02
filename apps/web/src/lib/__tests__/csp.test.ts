import { describe, expect, it, vi } from 'vitest'
import nextConfig, { NOT_ADMIN } from '../../../next.config'
import { ANALYTICS_SOURCES } from '../../features/analytics/lib/paths'
import { GOOGLE_ANALYTICS_SOURCES, siteCsp, supabaseHostOf } from '../csp'

async function policy(): Promise<Map<string, string>> {
  const rules = (await nextConfig.headers?.()) ?? []
  const csp = rules
    .flatMap((rule) => rule.headers)
    .find((header) => header.key.toLowerCase() === 'content-security-policy')?.value
  return new Map(
    (csp ?? '').split('; ').map((directive) => {
      const [name = '', ...sources] = directive.split(' ')
      return [name, sources.join(' ')]
    }),
  )
}

describe('Content Security Policy (SEC-15) and Turnstile (SEC-9)', () => {
  it('lets Cloudflare Turnstile’s script run and its challenge frame load', async () => {
    const csp = await policy()
    expect(csp.get('script-src')).toContain('https://challenges.cloudflare.com')
    expect(csp.get('frame-src')).toBe('https://challenges.cloudflare.com')
  })

  it('opens nothing else to Cloudflare, and still refuses to be framed', async () => {
    const csp = await policy()
    for (const directive of ['connect-src', 'img-src', 'style-src', 'form-action']) {
      expect(csp.get(directive), directive).not.toContain('cloudflare')
    }
    expect(csp.get('default-src')).toBe("'self'")
    expect(csp.get('frame-ancestors')).toBe("'none'")
    expect(csp.get('object-src')).toBe("'none'")
  })
})

describe('the admin area keeps its own policy (ADMIN-SPEC §2.3)', () => {
  const notAdmin = new RegExp(`^/${NOT_ADMIN}$`)

  it('leaves /admin out of the site-wide policy, and nothing else', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    const withCsp = rules.filter((rule) =>
      rule.headers.some((header) => header.key.toLowerCase() === 'content-security-policy'),
    )
    expect(withCsp.map((rule) => rule.source)).toEqual([`/:path(${NOT_ADMIN})`])
    for (const path of ['/', '/pricing', '/app/domains', '/administrator', '/legal/admin']) {
      expect(notAdmin.test(path), path).toBe(true)
    }
    for (const path of ['/admin', '/admin/', '/admin/refunds/1']) {
      expect(notAdmin.test(path), path).toBe(false)
    }
  })

  it('still sends the other security headers everywhere', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    const everywhere = rules.find((rule) => rule.source === '/:path*')
    expect(everywhere?.headers.map((header) => header.key)).toEqual(
      expect.arrayContaining([
        'X-Content-Type-Options',
        'X-Frame-Options',
        'Strict-Transport-Security',
      ]),
    )
  })
})

describe('one site policy for the config and the proxy (ADMIN-SPEC D9)', () => {
  it('is the policy next.config.ts sends', async () => {
    const csp = (await policy()).get('connect-src') ?? ''
    expect(csp).toMatch(/^'self' https:\/\/\S+ wss:\/\/\S+$/)
  })

  it('reads the Supabase host from its URL, and falls back to the project wildcard', () => {
    expect(supabaseHostOf('https://abc.supabase.co')).toBe('abc.supabase.co')
    expect(supabaseHostOf('not a url')).toBe('*.supabase.co')
    expect(supabaseHostOf(undefined)).toBe('*.supabase.co')
  })

  it("allows 'unsafe-eval' for React's tooling in development only", () => {
    const live = siteCsp({ supabaseHost: 'abc.supabase.co', development: false })
    const dev = siteCsp({ supabaseHost: 'abc.supabase.co', development: true })
    expect(live).not.toContain("'unsafe-eval'")
    expect(dev).toContain("'unsafe-eval'")
    expect(live).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co")
  })
})

describe('Google Analytics opens the policy on the public pages only (SEC-15)', () => {
  const base = { supabaseHost: 'abc.supabase.co', development: false }
  // accounts.google.com is there anyway, for "Continue with Google" (form-action).
  const analyticsHosts = /googletagmanager|google-analytics|analytics\.google/

  it('adds Google’s hosts only when asked, and only where gtag.js needs them', () => {
    const plain = siteCsp(base)
    const withGoogle = new Map(
      siteCsp({ ...base, analytics: true })
        .split('; ')
        .map((directive) => {
          const [name = '', ...sources] = directive.split(' ')
          return [name, sources.join(' ')]
        }),
    )
    expect(plain).not.toMatch(analyticsHosts)
    expect(withGoogle.get('script-src')).toContain(GOOGLE_ANALYTICS_SOURCES.script)
    expect(withGoogle.get('img-src')).toContain(GOOGLE_ANALYTICS_SOURCES.img)
    expect(withGoogle.get('connect-src')).toContain(GOOGLE_ANALYTICS_SOURCES.connect)
    for (const directive of ['frame-src', 'form-action', 'default-src', 'style-src']) {
      expect(withGoogle.get(directive), directive).not.toMatch(analyticsHosts)
    }
  })

  it('sends that policy on the public pages alone, and only while the ID is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-TEST123')
    vi.resetModules()
    try {
      const { default: config } = await import('../../../next.config')
      const rules = (await config.headers?.()) ?? []
      const withCsp = rules.filter((rule) =>
        rule.headers.some((header) => header.key === 'content-security-policy'),
      )
      expect(withCsp.map((rule) => rule.source)).toEqual([
        `/:path(${NOT_ADMIN})`,
        ...ANALYTICS_SOURCES,
      ])
      const [site, ...publicPages] = withCsp.map((rule) => rule.headers[0]?.value ?? '')
      expect(site).not.toMatch(analyticsHosts)
      for (const value of publicPages) expect(value).toContain(GOOGLE_ANALYTICS_SOURCES.script)
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
})
