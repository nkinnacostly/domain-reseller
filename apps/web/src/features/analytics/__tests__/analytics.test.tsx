import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let pathname = '/search'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))

const reloadPage = vi.fn()
vi.mock('../lib/gtag', async (original) => ({
  ...(await original<typeof import('../lib/gtag')>()),
  reloadPage: () => reloadPage(),
}))

const { Analytics } = await import('../components/analytics')
const { CONSENT_KEY, writeConsent } = await import('../lib/consent')
const { GTAG_SCRIPT_ID, cleanUrl, resetGtagForTests } = await import('../lib/gtag')

const ID = 'G-TEST123'

/** What gtag.js was told, as plain arrays (it is given Arguments objects). */
const calls = () => (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>))
const pageViews = () => calls().filter(([kind, name]) => kind === 'event' && name === 'page_view')
const script = () => document.getElementById(GTAG_SCRIPT_ID)

/** The document was served for this URL (its CSP follows that path). */
function servedAt(url: string) {
  window.history.replaceState(null, '', url)
  pathname = new URL(url, window.location.origin).pathname
}

beforeEach(() => {
  window.localStorage.clear()
  reloadPage.mockClear()
  servedAt('/search?q=secret-name.com')
})

afterEach(() => {
  resetGtagForTests()
})

describe('the analytics banner asks first (NDPA consent, N9)', () => {
  it('asks on a public page, with Allow and Refuse weighed the same', async () => {
    render(<Analytics measurementId={ID} />)
    const banner = await screen.findByRole('region', { name: 'Analytics cookies' })
    const allow = screen.getByRole('button', { name: 'Allow' })
    const refuse = screen.getByRole('button', { name: 'Refuse' })
    expect(allow.className).toBe(refuse.className)
    expect(banner).toHaveTextContent('never what you search for, your cart or your account')
    expect(script()).toBeNull()
  })

  it('does not ask on the cart, checkout or account pages', async () => {
    for (const path of ['/cart', '/app/checkout', '/app/domains', '/sign-in']) {
      servedAt(path)
      const { unmount } = render(<Analytics measurementId={ID} />)
      await act(async () => undefined)
      expect(screen.queryByRole('region', { name: 'Analytics cookies' }), path).toBeNull()
      unmount()
    }
  })

  it('loads nothing and stops asking once refused', async () => {
    render(<Analytics measurementId={ID} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Refuse' }))
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('denied')
    expect(screen.queryByRole('region', { name: 'Analytics cookies' })).toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(script()).toBeNull()
    expect(window.dataLayer).toBeUndefined()
  })
})

describe('Google Analytics, once allowed, sends pages without their queries (§18.4)', () => {
  it('loads gtag.js and reports the page by its path alone', async () => {
    render(<Analytics measurementId={ID} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Allow' }))
    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('granted')
    await waitFor(() => expect(script()).not.toBeNull())
    expect(script()?.getAttribute('src')).toBe(
      'https://www.googletagmanager.com/gtag/js?id=G-TEST123',
    )
    expect(pageViews()).toHaveLength(1)
    expect(pageViews()[0]?.[2]).toMatchObject({
      page_location: `${window.location.origin}/search`,
    })
    expect(JSON.stringify(calls())).not.toContain('secret-name')
  })

  it('sends no page view, signals or ad personalisation of gtag’s own', async () => {
    window.localStorage.setItem(CONSENT_KEY, 'granted')
    render(<Analytics measurementId={ID} />)
    await waitFor(() => expect(script()).not.toBeNull())
    const config = calls().find(([kind]) => kind === 'config')
    expect(config?.[1]).toBe(ID)
    expect(config?.[2]).toMatchObject({
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    })
  })

  it('loads nothing into a document served for the cart, even once allowed', async () => {
    window.localStorage.setItem(CONSENT_KEY, 'granted')
    servedAt('/cart')
    const { rerender } = render(<Analytics measurementId={ID} />)
    pathname = '/pricing'
    rerender(<Analytics measurementId={ID} />)
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(script()).toBeNull()
  })

  it('reloads without Google when the visit moves on to checkout', async () => {
    window.localStorage.setItem(CONSENT_KEY, 'granted')
    const { rerender } = render(<Analytics measurementId={ID} />)
    await waitFor(() => expect(script()).not.toBeNull())
    pathname = '/app/checkout'
    rerender(<Analytics measurementId={ID} />)
    expect(reloadPage).toHaveBeenCalledTimes(1)
  })

  it('removes Google’s cookies and reloads when the visitor withdraws', async () => {
    window.localStorage.setItem(CONSENT_KEY, 'granted')
    render(<Analytics measurementId={ID} />)
    await waitFor(() => expect(script()).not.toBeNull())
    // biome-ignore lint/suspicious/noDocumentCookie: standing in for gtag.js setting its cookies.
    document.cookie = '_ga=GA1.1.123.456; Path=/'
    // biome-ignore lint/suspicious/noDocumentCookie: as above.
    document.cookie = '_ga_TEST123=GS1.1.789; Path=/'
    act(() => writeConsent('denied'))
    expect(document.cookie).not.toMatch(/_ga/)
    expect(reloadPage).toHaveBeenCalledTimes(1)
  })
})

describe('cleanUrl', () => {
  it('keeps the origin and path, and drops the query and fragment', () => {
    expect(cleanUrl('https://mydomainshub.com/whois?domain=acme.ng#top')).toBe(
      'https://mydomainshub.com/whois',
    )
    expect(cleanUrl('')).toBe('')
    expect(cleanUrl('not a url')).toBe('')
  })
})
