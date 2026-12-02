'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  CONSENT_EVENT,
  CONSENT_KEY,
  type Consent,
  clearGoogleCookies,
  readConsent,
  writeConsent,
} from '../lib/consent'
import { currentPage, isGtagLoaded, loadGtag, reloadPage, sendPageView } from '../lib/gtag'
import { isAnalyticsPath } from '../lib/paths'

/**
 * Google Analytics, by consent, on the public pages only.
 *
 *  • Nothing loads until a visitor taps Allow on the banner, which asks on the
 *    public pages alone. Allow and Refuse weigh the same (N9); either answer
 *    can be changed under Cookies in the privacy notice.
 *  • gtag.js loads only into a document served for a public page, whose
 *    content security policy lets Google in (next.config.ts). A visit that
 *    started on the cart or in the account sends nothing until a public page
 *    is loaded afresh.
 *  • A script cannot be unloaded. So when a document that has gtag.js moves on
 *    to a page outside the public ones — the cart, checkout, the account — or
 *    the visitor refuses, the page is loaded afresh, without it (SEC-15: no
 *    third-party scripts on checkout).
 */
export function Analytics({ measurementId }: { measurementId: string }) {
  const pathname = usePathname()
  // `undefined` until read from storage after mount, so the server's HTML and
  // the first render agree, and the banner never flashes at someone who chose.
  const [consent, setConsent] = useState<Consent | null | undefined>(undefined)
  const documentAllowsGoogle = useRef(false)
  const reported = useRef<string | null>(null)
  const referrer = useRef('')

  useEffect(() => {
    documentAllowsGoogle.current = isAnalyticsPath(documentPath())
    referrer.current = document.referrer
    setConsent(readConsent())
    const onChange = (event: Event) => setConsent((event as CustomEvent<Consent | null>).detail)
    const onStorage = (event: StorageEvent) => {
      if (event.key === CONSENT_KEY || event.key === null) setConsent(readConsent())
    }
    window.addEventListener(CONSENT_EVENT, onChange)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(CONSENT_EVENT, onChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    if (consent === 'denied') clearGoogleCookies(measurementId)
  }, [consent, measurementId])

  useEffect(() => {
    if (consent === undefined) return
    const publicPage = isAnalyticsPath(pathname)
    if (isGtagLoaded() && (!publicPage || consent !== 'granted')) {
      reloadPage()
      return
    }
    if (consent !== 'granted' || !publicPage || !documentAllowsGoogle.current) return
    if (reported.current === pathname) return
    // The new page's title is written as it renders; read it once that is done.
    const timer = window.setTimeout(() => {
      reported.current = pathname
      const page = currentPage(referrer.current)
      referrer.current = window.location.href
      loadGtag(measurementId, page)
      sendPageView(page)
    }, TITLE_SETTLE_MS)
    return () => window.clearTimeout(timer)
  }, [consent, pathname, measurementId])

  if (consent !== null || !isAnalyticsPath(pathname)) return null
  return (
    <section
      aria-label="Analytics cookies"
      className="fixed inset-x-0 bottom-0 z-50 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 print:hidden"
    >
      <div className="mx-auto max-w-2xl rounded-2xl border bg-background p-4 shadow-lg shadow-black/15 sm:flex sm:items-center sm:gap-5">
        <p className="text-pretty text-sm/6 text-foreground">
          May we use Google Analytics to see which of our pages help people? It sets cookies and
          tells Google, in the United States, which public pages you open — never what you search
          for, your cart or your account.{' '}
          <Link href="/legal/privacy#cookies" className="underline underline-offset-4">
            Privacy notice
          </Link>
        </p>
        <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
          <Button variant="outline" size="sm" onClick={() => writeConsent('denied')}>
            Refuse
          </Button>
          <Button variant="outline" size="sm" onClick={() => writeConsent('granted')}>
            Allow
          </Button>
        </div>
      </div>
    </section>
  )
}

/** Long enough for a client navigation's new title to land in the document. */
export const TITLE_SETTLE_MS = 300

/** The path this document was served for, whatever client navigation did since. */
function documentPath(): string {
  const [entry] = window.performance?.getEntriesByType?.('navigation') ?? []
  try {
    return new URL(entry?.name || window.location.href).pathname
  } catch {
    return window.location.pathname
  }
}
