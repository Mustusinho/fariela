// Only the explicitly enabled production origin can reserve a map. The pk token
// is public once used; restrict it to that same origin in Mapbox as well.
export function mapsAvailable(config, origin, env = process.env) {
  return Boolean(
    env.VERCEL_ENV === 'production' &&
      env.MAPBOX_MAPS_ENABLED === 'true' &&
      config.storage &&
      env.RATE_LIMIT_SALT?.length >= 32 &&
      /^pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(env.MAPBOX_PUBLIC_TOKEN || '') &&
      origin?.startsWith('https://') &&
      config.appUrl === origin + '/'
  )
}

// Use stable global keys: deploys and salt rotation must not reset the budget.
// Fixed 24-hour windows also bound any 31-day period to at most 32,000 starts,
// including one partial window either side of the provider's billing boundary.
export async function reserveMap(supabase) {
  if (!supabase) return false
  for (const [key, limit, seconds] of [
    ['fariela:maps:day', 1000, 86400],
    ['fariela:maps:month', 35000, 31 * 86400]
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
