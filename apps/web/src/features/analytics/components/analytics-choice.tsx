'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CONSENT_EVENT, type Consent, readConsent, writeConsent } from '../lib/consent'

const STATUS: Record<Consent | 'unset', string> = {
  granted: 'You have allowed Google Analytics on this browser.',
  denied: 'You have refused Google Analytics on this browser.',
  unset: 'You have not chosen yet, so Google Analytics is off on this browser.',
}

/**
 * Where a visitor changes their analytics answer (the privacy notice, under
 * Cookies): withdrawing is one tap, as giving was. The banner's own component
 * does the rest — it clears Google's cookies and reloads without Google.
 */
export function AnalyticsChoice() {
  const [consent, setConsent] = useState<Consent | null | undefined>(undefined)

  useEffect(() => {
    setConsent(readConsent())
    const onChange = (event: Event) => setConsent((event as CustomEvent<Consent | null>).detail)
    window.addEventListener(CONSENT_EVENT, onChange)
    return () => window.removeEventListener(CONSENT_EVENT, onChange)
  }, [])

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p role="status" className="basis-full">
        {consent === undefined ? null : STATUS[consent ?? 'unset']}
      </p>
      <Button
        variant="outline"
        size="sm"
        disabled={consent === 'granted'}
        onClick={() => writeConsent('granted')}
      >
        Allow analytics
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={consent === 'denied'}
        onClick={() => writeConsent('denied')}
      >
        Refuse analytics
      </Button>
    </div>
  )
}
