// Browser tokens must be URL-restricted to their configured origin in Mapbox.
export function mapboxToken(config, origin, env = process.env) {
  const production =
    env.VERCEL_ENV === 'production' && env.MAPBOX_MAPS_ENABLED === 'true' && config.storage
  const preview = env.VERCEL_ENV === 'preview' && config.mapsPreview
  const appUrl =
    preview && env.VERCEL_BRANCH_URL ? `https://${env.VERCEL_BRANCH_URL}/` : config.appUrl
  if (!origin?.startsWith('https://') || appUrl !== origin + '/') return null
  if ((env.RATE_LIMIT_SALT?.length ?? 0) < 32) return null
  const token = production
    ? env.MAPBOX_PUBLIC_TOKEN
    : preview
      ? env.MAPBOX_PREVIEW_PUBLIC_TOKEN
      : ''
  return /^pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token || '') ? token : null
}

export function mapsAvailable(config, origin, env = process.env) {
  return Boolean(mapboxToken(config, origin, env))
}

// Use stable global keys: deploys and salt rotation must not reset the budget.
// Fixed 24-hour windows also bound any 31-day period to at most 32,000 starts,
// including one partial window either side of the provider's billing boundary.
export async function reserveMap(supabase, preview = false, env = process.env) {
  const expanded = preview && env.FARIELA_PREVIEW_MAP_BUDGET === 'expanded'
  const [day, month] = preview ? (expanded ? [100, 1000] : [20, 200]) : [1000, 35000]
  if (!supabase) return false
  const namespace = preview ? 'fariela:preview-maps' : 'fariela:maps'
  for (const [key, limit, seconds] of [
    [`${namespace}:day`, day, 86400],
    [`${namespace}:month`, month, 31 * 86400]
  ]) {
    const { data, error } = await supabase.rpc('consume_rate_limit', {
      p_key: key,
      p_limit: limit,
      p_window: seconds
    })
    if (error || data !== true) return false
  }
  return true
}
