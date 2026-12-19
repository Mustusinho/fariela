export const flag = (value) => value === 'true'
export function httpsUrl(value) {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : null
  } catch {
    return null
  }
}
export function readConfig(env = process.env) {
  const production = env.NODE_ENV === 'production'
  // A branch preview can exercise the product without inherited live provider credentials.
  // This flag never disables production integration checks or production services.
  const previewChecklist =
    env.VERCEL_ENV === 'preview' &&
    flag(env.FARIELA_PREVIEW_CHECKLIST ?? env.FEMINTRAVEL_PREVIEW_CHECKLIST)
  // A deliberately local-only public release must ignore inherited provider credentials.
  const publicLocalOnly = env.VERCEL_ENV === 'production' && flag(env.FARIELA_PUBLIC_LOCAL_ONLY)
  const integrations = !previewChecklist && !publicLocalOnly
  const model = (env.OPENAI_TRAVEL_MODEL || 'gpt-6-luna').trim()
  const previewBudgetReady =
    previewChecklist &&
    Boolean(
      httpsUrl(env.SUPABASE_URL) &&
        env.SUPABASE_SERVICE_ROLE_KEY &&
        env.RATE_LIMIT_SALT?.length >= 32
    )
  const aiPreview = previewBudgetReady && flag(env.FARIELA_PREVIEW_AI)
  const mapsPreview = previewBudgetReady && flag(env.FARIELA_PREVIEW_MAPBOX)
  const previewTripSave = previewBudgetReady && flag(env.FARIELA_PREVIEW_TRIP_SAVE)
  const storage = integrations && Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)
  return {
    production,
    aiPreview,
    mapsPreview,
    previewTripSave,
    tripStorage: storage || previewTripSave,
    previewChecklist,
    publicLocalOnly,
    appUrl: httpsUrl(env.NEXT_PUBLIC_APP_URL),
    indexable:
      env.VERCEL_ENV === 'production' &&
      flag(env.SITE_INDEXING_ENABLED) &&
      Boolean(httpsUrl(env.NEXT_PUBLIC_APP_URL)),
    model,
    ai: (integrations || aiPreview) && model === 'gpt-6-luna' && Boolean(env.OPENAI_API_KEY),
    storage,
    email: integrations && Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
    contact: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.NEXT_PUBLIC_CONTACT_EMAIL || '')
      ? env.NEXT_PUBLIC_CONTACT_EMAIL
      : null,
    analytics: integrations && flag(env.NEXT_PUBLIC_ANALYTICS_ENABLED)
  }
}
export function socialLinks(env = process.env) {
  return ['INSTAGRAM', 'TIKTOK', 'YOUTUBE', 'PINTEREST', 'FACEBOOK', 'X'].flatMap((platform) => {
    const url = httpsUrl(env[`NEXT_PUBLIC_SOCIAL_${platform}`])
    return url
      ? [
          {
            label: platform === 'X' ? 'X / Twitter' : platform[0] + platform.slice(1).toLowerCase(),
            url
          }
        ]
      : []
  })
}
export function configErrors(env = process.env) {
  const c = readConfig(env),
    errors = []
  if (env.VERCEL_ENV === 'production' && !c.appUrl)
    errors.push('NEXT_PUBLIC_APP_URL must be an HTTPS origin for production.')
  if (c.appUrl) {
    const url = new URL(c.appUrl)
    if (url.href !== `${url.origin}/`)
      errors.push('NEXT_PUBLIC_APP_URL must be an origin without a path, query or fragment.')
  }
  if (!c.previewChecklist && !c.publicLocalOnly) {
    if (Boolean(env.SUPABASE_URL) !== Boolean(env.SUPABASE_SERVICE_ROLE_KEY))
      errors.push('Set both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
    if (c.storage && !httpsUrl(env.SUPABASE_URL)) errors.push('SUPABASE_URL must be HTTPS.')
    if (
      (c.ai || c.email || c.analytics || c.storage) &&
      env.NODE_ENV === 'production' &&
      (!c.storage || !env.RATE_LIMIT_SALT || env.RATE_LIMIT_SALT.length < 32)
    )
      errors.push(
        'Production integrations require Supabase storage and a RATE_LIMIT_SALT of at least 32 characters.'
      )
    if (Boolean(env.RESEND_API_KEY) !== Boolean(env.EMAIL_FROM))
      errors.push('Set both RESEND_API_KEY and EMAIL_FROM.')
  }
  if (env.NEXT_PUBLIC_CONTACT_EMAIL && !c.contact)
    errors.push('NEXT_PUBLIC_CONTACT_EMAIL must be a valid email.')
  if (c.email && !c.contact)
    errors.push('Configure a verified NEXT_PUBLIC_CONTACT_EMAIL before enabling email.')
  if (env.VERCEL_ENV === 'production' && !c.contact)
    errors.push('Configure a verified NEXT_PUBLIC_CONTACT_EMAIL before production launch.')
  return errors
}
