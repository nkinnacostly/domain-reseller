import type { Metadata } from 'next'
import Link from 'next/link'
import { AnalyticsChoice } from '@/features/analytics/components/analytics-choice'
import { analyticsId } from '@/features/analytics/lib/consent'
import {
  EmailLink,
  LegalPage,
  LegalSection,
  PolicyLink,
} from '@/features/legal/components/legal-page'
import { pageMetadata } from '@/features/seo/lib/metadata'
import { isAiEnabled } from '@/lib/ai'
import { BUSINESS, POLICY_LINKS, SPONSORING_REGISTRAR } from '@/lib/business'
import { emailProvider } from '@/lib/email/provider'
import { isTurnstileEnabled } from '@/lib/turnstile'

export const metadata: Metadata = pageMetadata({
  title: 'Privacy notice',
  description: `What personal data ${BUSINESS.brand} collects, why, who receives it, and your rights under the Nigeria Data Protection Act 2023.`,
  path: '/legal/privacy',
})

/**
 * Privacy notice (PRD CMP-14, §7.7; NDPA 2023). Every statement matches the
 * code as of the date shown: the cookies are the Supabase session and the two
 * cart cookies (features/cart/lib/token*.ts), searches are not stored by us
 * (FR-S7), and no advertising scripts are loaded.
 *
 * Google Analytics is listed only while it is switched on
 * (NEXT_PUBLIC_GA_MEASUREMENT_ID, features/analytics): then, and only after a
 * visitor allows it, it runs on the public pages, sees each page's address
 * without its query, and sets `_ga` and `_ga_…` for 13 months from the last
 * visit. The property keeps event data 2 months and user data 14 months (its
 * Data retention settings, 2 Dec 2026). Off, the notice says no analytics.
 *
 * Cloudflare Turnstile and its search pass cookie (SEC-9) are listed only
 * while the check is switched on (both keys set, lib/turnstile.ts): with
 * them unset nothing reaches Cloudflare, and N9b forbids saying it does.
 * DeepSeek is listed only while the AI features are on (DEEPSEEK_API_KEY,
 * lib/ai.ts): it receives the name finder's description and help centre
 * questions, with email addresses and phone numbers taken out, and, when
 * asked, a domain's nameserver checks with the domain's name taken out; and
 * a newly bought domain's name when it contains a listed brand (migration
 * 73, apps/gateway/src/screening); and an alert's words, domains and contact
 * details masked, when an admin asks the ops copilot (migration 74); and a
 * customer's instruction to the portfolio copilot, domains and contact
 * details masked, never the account's domains (feature 7); and messages to
 * the site assistant and the conversation before them, with email addresses
 * and phone numbers taken out (AI phase 5) — nothing else.
 * Likewise the email processor is the one EMAIL_PROVIDER names — Brevo in
 * France, or Amazon SES in London — never both, never the one not in use.
 *
 * SSL certificates (FR-SSL-4, migration 39): the CSR, names, approval
 * address and certificate contact go to DomainNameAPI and Sectigo; a key we
 * make for the customer passes through once and is never stored or logged.
 */
export default function PrivacyPage() {
  const hasBotCheck = isTurnstileEnabled()
  const sendsWithSes = emailProvider() === 'ses'
  const usesAi = isAiEnabled()
  const usesAnalytics = Boolean(analyticsId())
  // SES sends from London, already on the list; Brevo adds the European Union.
  const emailPlaces = sendsWithSes
    ? 'Türkiye, the United Kingdom, the United States'
    : 'Türkiye, the United Kingdom, the United States, the European Union (for our emails)'
  // DeepSeek keeps what it receives in China; nothing it receives names a person.
  const destinations = `${emailPlaces}${usesAi ? ', China (for our AI features)' : ''} and the country of your extension’s registry`
  return (
    <LegalPage
      path="/legal/privacy"
      title="Privacy notice"
      intro={
        <p>
          How {BUSINESS.brand} handles your personal data, and your rights under the Nigeria Data
          Protection Act 2023. Registering a domain means sharing some details with registries
          around the world — this notice explains exactly what, and why.
        </p>
      }
    >
      <LegalSection id="controller" title="Who is responsible">
        <p>
          {BUSINESS.operator} ({BUSINESS.rcNumber}), trading as {BUSINESS.brand}, is the data
          controller. For anything about your data, email <EmailLink />.
        </p>
      </LegalSection>

      <LegalSection id="collect" title="What we collect">
        <ul>
          <li>
            <strong>Your account:</strong> email address, name and, if you add them, phone number
            and business details. Your password is handled by our sign-in provider and never stored
            in readable form. If you turn on two-factor authentication, its secret is stored the
            same way.
          </li>
          <li>
            <strong>If you sign in with Google:</strong> Google tells us your name, email address
            and profile picture. We keep the name and email address, as for any account.
          </li>
          <li>
            <strong>Domain contact details:</strong> name, company, email, phone and postal address
            for each domain’s owner (the registrant), and for its administrative, technical and
            billing contacts where you name someone else. We keep the registrant you use, and any
            contacts you save, so you do not have to type them again.
          </li>
          <li>
            <strong>Your domains and orders:</strong> the domains you buy, their settings (such as
            nameservers), and your orders and payments — amount, method and Flutterwave’s reference.{' '}
            <strong>We never receive your card details</strong>; Flutterwave handles them.
          </li>
          <li>
            <strong>SSL certificates:</strong> the names each certificate is for, the certificate
            request (CSR) you send, the address you chose to approve it, the contact you give for
            it, and the issued certificate. If you ask us to make the private key and CSR for you,
            our supplier makes the key and we pass it to your browser once —{' '}
            <strong>we do not store or log it</strong>.
          </li>
          <li>
            <strong>Your cart:</strong> the domains and certificates in it, found through a random
            code in a cookie if you are not signed in.
          </li>
          <li>
            <strong>Where you are signed in:</strong> for each device signed in to your account, the
            browser it reports, its IP address, and when it signed in and last renewed its sign-in.
            Our sign-in provider keeps these until that session ends; you can see them, and sign a
            device out, in Settings.
          </li>
          <li>
            <strong>The devices you sign in from:</strong> the browser and system each one reports,
            such as “Chrome on macOS” — no address — so we can email you when a new one signs in.
          </li>
          <li>
            <strong>The emails we send you:</strong> what each was about, when it was sent and
            whether it was delivered.
          </li>
          <li>
            <strong>Technical data:</strong> our hosting providers keep standard request logs, which
            include IP addresses and the addresses of pages you visit, for a short time. To stop one
            connection from overloading search, we count the searches it runs, the names it checks
            in bulk search and the names it adds to a cart in one go, against a one-way hash of the
            IP address — never the address itself.
          </li>
          {usesAnalytics ? (
            <li>
              <strong>If you allow analytics:</strong> Google Analytics records which of our public
              pages you open — each page’s address without anything after a “?”, so never what you
              searched for — the page that sent you, when, and what your browser reports: its type,
              your device and screen, your language and a rough location, worked out from your IP
              address, which Google says it does not store. Its cookies tell your visits apart. It
              never runs on the cart, checkout, your account or the sign-in pages.
            </li>
          ) : null}
        </ul>
        {usesAnalytics ? (
          <p>
            We do not keep a record of the domains you search for, and we use no advertising
            trackers. Google Analytics runs only if you allow it, only on our public pages, and is
            never sent the domains you search for. A CSV file you upload to bulk search is read on
            your device: only the names in it are sent to us, to be checked, and the file itself
            never is.
          </p>
        ) : (
          <p>
            We do not keep a record of the domains you search for, and we do not use analytics or
            advertising trackers. A CSV file you upload to bulk search is read on your device: only
            the names in it are sent to us, to be checked, and the file itself never is.
          </p>
        )}
      </LegalSection>

      <LegalSection id="why" title="Why we use it, and on what legal basis">
        <ul>
          <li>
            <strong>To run your account and register your domains</strong> — necessary to perform
            our contract with you.
          </li>
          <li>
            <strong>To send a domain’s contact details to the registrar and registry</strong> — the
            registrant and the administrative, technical and billing contacts — which the
            registration itself requires — necessary to perform the contract, and required by the
            registry’s and ICANN’s rules.
          </li>
          <li>
            <strong>To order and manage your SSL certificates</strong> — sending the certificate
            request, names, approval address and contact to our supplier and the certificate
            authority — necessary to perform the contract, and required by the certificate
            authority’s rules.
          </li>
          <li>
            <strong>To take payments and keep tax and accounting records</strong> — contract and
            legal obligation.
          </li>
          <li>
            <strong>To keep the service secure and handle abuse and fraud</strong> — our legitimate
            interest in protecting you, us and others. That includes the security emails we send
            when a new device signs in or a sensitive setting changes.
          </li>
          <li>
            <strong>To email you receipts, news of your domains and renewal reminders</strong> —
            necessary to perform our contract; the renewal reminders are also required by ICANN’s
            Expired Registration Recovery Policy.
          </li>
          {usesAnalytics ? (
            <li>
              <strong>To see which of our public pages help people (Google Analytics)</strong> —
              your consent, which you can withdraw at any time under Cookies below.
            </li>
          ) : null}
        </ul>
        <p>We do not sell your data or use it for advertising.</p>
      </LegalSection>

      <LegalSection id="share" title="Who receives it">
        <ul>
          <li>
            <strong>Our registration supplier DomainNameAPI</strong> and its ICANN-accredited
            registrar, {SPONSORING_REGISTRAR.name} ({SPONSORING_REGISTRAR.country}) — registrant
            details, to register and manage your domain.
          </li>
          <li>
            <strong>The registry for your extension</strong> — for example Verisign (United States)
            for .com. Registries receive registrant details and may publish some of them.
          </li>
          <li>
            <strong>For SSL certificates: DomainNameAPI and Sectigo</strong>, the certificate
            authority — the certificate request, the names, the approval address and the certificate
            contact. Sectigo emails the approval address, and publishes every certificate it issues,
            with the names in it, in public Certificate Transparency logs, as browsers require. A
            private key made for you passes through DomainNameAPI’s system and ours on its way to
            your browser.
          </li>
          <li>
            <strong>Flutterwave</strong> — to process your payment. Its payment notifications reach
            us through a webhook service we operate for our businesses.
          </li>
          <li>
            <strong>Supabase</strong> — our database and sign-in provider; your data is stored in
            London, United Kingdom.
          </li>
          <li>
            <strong>Fly.io</strong> — runs our registration service, in London, United Kingdom.
          </li>
          <li>
            <strong>Google</strong> — only if you choose to sign in with Google: it confirms who you
            are to us (United States).
          </li>
          <li>
            <strong>Vercel</strong> — hosts this website (United States, with servers worldwide).
          </li>
          {usesAnalytics ? (
            <li>
              <strong>Google Analytics</strong> — only if you allow analytics: the public pages you
              open and what your browser reports, as above, to give us visit statistics (United
              States). Google signals and ad personalisation are switched off.
            </li>
          ) : null}
          {sendsWithSes ? (
            <li>
              <strong>Amazon Web Services (Amazon SES)</strong> — sends our emails: your email
              address and each message (United Kingdom, London region).
            </li>
          ) : (
            <li>
              <strong>Brevo</strong> — sends our emails: your email address and each message
              (France, European Union).
            </li>
          )}
          {usesAi ? (
            <li>
              <strong>DeepSeek</strong> — suggests names in our name finder, answers questions in
              the help centre and in the assistant on each page from our own help pages, works out
              what you are asking the assistant for, and explains a domain’s nameserver checks when
              you ask. It receives only what you type in the name finder, the help centre or the
              assistant (with the conversation so far), with email addresses and phone numbers taken
              out first, and the nameservers and check results, with your domain’s name taken out.
              When a domain bought from us has a name containing a well-known brand, bank or
              government service, that name alone is sent for a second opinion on whether a person
              should check it for phishing — your order is never held for it. When our staff ask it
              about an operations alert, it receives the alert’s text with domain names and contact
              details taken out. When you ask the copilot on your domains page, it receives your
              instruction with domain names, email addresses and phone numbers taken out — never
              your list of domains. DeepSeek keeps what it receives on servers in China. Nothing
              that names you is sent.
            </li>
          ) : null}
          {hasBotCheck ? (
            <li>
              <strong>Cloudflare Turnstile</strong> — tells people from bots when you sign up, ask
              for a sign-in link or a password reset, run a bulk search, or search many times in a
              few minutes. It sees your IP address and signals from your browser (United States).
            </li>
          ) : null}
          <li>
            <strong>Authorities and dispute providers</strong>, where the law, a court order or a
            domain dispute requires it.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="abroad" title="Transfers outside Nigeria">
        <p>
          Registering a domain is international by nature, so your data goes to {destinations}. We
          transfer it because it is necessary to provide the registration you asked for, and rely on
          our providers’ data protection terms where they offer them.
          {usesAnalytics
            ? ' Google Analytics data goes to the United States only if you allow analytics, on the basis of that consent.'
            : null}
        </p>
      </LegalSection>

      <LegalSection id="public" title="The public registration record">
        <p>
          Registries publish registration data in a public record (RDAP, formerly WHOIS), under
          ICANN’s{' '}
          <PolicyLink href={POLICY_LINKS.registrationDataPolicy}>
            Registration Data Policy
          </PolicyLink>
          . Where the extension allows it, contact privacy keeps your personal details out of that
          record, at no charge.
        </p>
      </LegalSection>

      <LegalSection id="keep" title="How long we keep it">
        <ul>
          <li>Account details: while your account is open.</li>
          <li>
            A domain’s contact details: for as long as the domain is registered, and afterwards for
            as long as registry and ICANN rules require. Saved contacts: until you delete them or
            close your account.
          </li>
          <li>Orders and payments: for as long as tax and accounting law requires.</li>
          <li>
            SSL certificates, with their request, approval address and contact: while your account
            is open. A private key made for you: not at all.
          </li>
          <li>The cart cookie: 60 days.</li>
          {usesAnalytics ? (
            <li>
              Analytics, if you allow it: Google’s cookies last 13 months from your last visit.
              Google keeps the record of each visit for 2 months, and what ties your visits together
              for 14 months from your last one; our reports keep only totals.
            </li>
          ) : null}
          <li>
            Records of the emails we send: 90 days. Renewal reminders: three years, because we must
            be able to show they were sent. The devices you sign in from: while your account is
            open.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="cookies" title="Cookies">
        {usesAnalytics ? (
          <p>
            We use the cookies the site needs to work and, only if you allow analytics, Google
            Analytics’ cookies. None for advertising.
          </p>
        ) : (
          <p>We only use cookies the site needs to work — none for analytics or advertising.</p>
        )}
        <ul>
          <li>
            <strong>Sign-in cookies</strong> (starting <code>sb-</code>): keep you signed in until
            you sign out.
          </li>
          <li>
            <strong>
              <code>dr_cart</code>
            </strong>
            : finds your cart when you are not signed in. Lasts 60 days.
          </li>
          <li>
            <strong>
              <code>dr_cart_count</code>
            </strong>
            : the number shown on the cart icon. Lasts 60 days.
          </li>
          {hasBotCheck ? (
            <li>
              <strong>
                <code>dr_search_pass</code>
              </strong>
              : set when you pass Cloudflare’s check while searching, so you can keep searching and
              run bulk searches without being asked again. It works only from the connection that
              passed. Lasts 2 hours.
            </li>
          ) : null}
          {usesAnalytics ? (
            <li>
              <strong>
                <code>_ga</code> and <code>_ga_…</code>
              </strong>
              : Google Analytics’ cookies, set only if you allow analytics, to tell your visits
              apart. Last 13 months from your last visit.
            </li>
          ) : null}
        </ul>
        {usesAnalytics ? (
          <>
            <p>
              Your light or dark theme choice, and your answer about analytics, are kept in your
              browser’s own storage, not a cookie. You can change that answer here at any time;
              refusing removes Google’s cookies.
            </p>
            <AnalyticsChoice />
          </>
        ) : (
          <p>
            Your light or dark theme choice is kept in your browser’s own storage, not a cookie.
          </p>
        )}
      </LegalSection>

      <LegalSection id="security" title="How we protect it">
        <p>
          Everything travels over encrypted connections. Access to our systems is restricted, and
          you can protect your account with two-factor authentication — changing nameservers and
          other sensitive settings requires it.
        </p>
      </LegalSection>

      <LegalSection id="rights" title="Your rights">
        <p>Under the Nigeria Data Protection Act 2023 you can ask us to:</p>
        <ul>
          <li>give you a copy of your personal data;</li>
          <li>correct it if it is wrong;</li>
          <li>
            delete it — except what we must keep, such as the details of a domain that is still
            registered, or tax records;
          </li>
          <li>restrict or object to how we use it;</li>
          <li>give it to you in a form you can take elsewhere.</li>
        </ul>
        <p>
          Email <EmailLink /> to make a request; we may ask you to confirm who you are. If you are
          unhappy with how we handle your data, you can complain to the{' '}
          <PolicyLink href={POLICY_LINKS.ndpc}>Nigeria Data Protection Commission</PolicyLink>.
        </p>
      </LegalSection>

      <LegalSection id="age" title="Age">
        <p>{BUSINESS.brand} is for people aged 18 and over.</p>
      </LegalSection>

      <LegalSection id="changes" title="Changes to this notice">
        <p>
          We will update this notice when what we do with your data changes; the date at the top
          shows the current version. See also the{' '}
          <Link href="/legal/registration-agreement">registration agreement</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
