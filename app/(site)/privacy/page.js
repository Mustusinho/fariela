import { Copy } from '@/components/layout/LanguageProvider'
import TrustPage from '@/components/layout/TrustPage'
import { pageMetadata } from '@/lib/metadata'
import { readConfig } from '@/lib/config.mjs'
export const metadata = pageMetadata('Privacy Policy', 'What Fariela collects and why.', '/privacy')
export default function Privacy() {
  const c = readConfig()
  return (
    <TrustPage
      title="Privacy Policy"
      intro="This page describes the application's data handling. Optional features are available only when configured."
    >
      <h2><Copy>Trip planning</Copy></h2>
      <p>
        <Copy>We process destination, dates and travel preferences to generate your plan. The browser
        keeps a draft in session storage on this tab. Optional passport constraints are sent for
        generation but are not saved with a shared trip. Do not enter passport numbers or sensitive
        personal details.</Copy>
      </p>
      <h2><Copy>AI and hosting providers</Copy></h2>
      <p>
        <Copy>When AI is configured, trip choices and chat messages are sent to OpenAI to generate
        answers. The app is designed for Vercel hosting. When persistence is configured, Supabase
        stores kit requests, saved trips and optional product events. When email is configured,
        Resend processes email recipients and messages. These services have their own data
        processing policies; actual deployment settings govern provider retention.</Copy>
      </p>
      <h2><Copy>Exploring the globe</Copy></h2>
      <p>
        <Copy>When you choose satellite or street maps, your browser requests map tiles from Mapbox. If
        live lookup is available, submitted place names or selected map coordinates may be sent to
        OpenStreetMap’s Nominatim service. Selecting a point does not require access to your device
        location.</Copy>
      </p>
      <h2><Copy>Saved trips</Copy></h2>
      <p>
        <Copy>Saving is optional. Saved plans and non-sensitive preferences are accessible to anyone
        holding their opaque link for up to 30 days. Do not share private details in a plan. Links
        expire even before scheduled database cleanup runs.</Copy>
      </p>
      <h2><Copy>Kit requests and contact</Copy></h2>
      <p>
        <Copy>Kit requests store your name, email, consent time and request source when persistence is
        available. A checked option requests a one-time email; we do not automatically subscribe you
        to marketing. Contact messages are sent to the configured inbox when email delivery is
        enabled.</Copy>
      </p>
      <h2><Copy>Measurement and abuse protection</Copy></h2>
      <p>
        <Copy>Optional first-party events contain a limited action name, destination, provider and
        placement. They exclude names, email addresses and full trip preferences. Rate limits use
        salted, hashed request identifiers rather than raw IP addresses in the application database.
        Hosting providers may keep technical request logs.</Copy>
      </p>
      <h2><Copy>Retention and control</Copy></h2>
      <p>
        <Copy>The supplied cleanup job targets trips and events after 30 days, kit requests after 90 days
        and expired rate-limit records. The operator must schedule this job. Inbox and provider log
        retention are managed separately. You can clear local drafts and globe caches through
        browser settings.</Copy>
      </p>
      <h2><Copy>Requests about your data</Copy></h2>
      {c.contact ? (
        <p>
          <Copy>Contact</Copy> <a href={`mailto:${c.contact}`}>{c.contact}</a> <Copy>to request access, correction or
          deletion. We may need to verify the request.</Copy>
        </p>
      ) : (
        <p>
          <Copy>A verified privacy contact has not been configured on this deployment. Personal-data forms
          are unavailable until the deployment is configured.</Copy>
        </p>
      )}
      <p>
        <Copy>We do not sell personal information. External booking sites have separate privacy terms.
        This policy is not a guarantee of legal compliance.</Copy>
      </p>
    </TrustPage>
  )
}
