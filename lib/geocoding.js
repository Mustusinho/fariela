import 'server-only'
import { classifyLocation } from './location.mjs'
import { featuredDestinations } from './db/data'
import { getSupabase } from './db/supabase'
import { HttpError } from './server/http'
import { readConfig } from './config.mjs'
const cache = new Map(),
  inflight = new Map()
let lastRequest = 0
async function lookup(key, fn) {
  const hit = cache.get(key)
  if (hit && hit.until > Date.now()) return hit.value
  if (inflight.has(key)) return inflight.get(key)
  const p = fn()
    .then((value) => {
      if (cache.size > 300) cache.delete(cache.keys().next().value)
      cache.set(key, { value, until: Date.now() + 1800000 })
      return value
    })
    .finally(() => inflight.delete(key))
  inflight.set(key, p)
  return p
}
async function nominatim(path) {
  if (readConfig().previewChecklist)
    throw new HttpError(503, 'Location search is not configured. Choose a curated destination.')
  const { supabase } = getSupabase()
  if (supabase) {
    const { data, error } = await supabase.rpc('consume_rate_limit', {
      p_key: 'nominatim-global',
      p_limit: 1,
      p_window: 2
    })
    if (error || !data)
      throw new HttpError(429, 'Location search is busy. Please retry in a moment.')
  } else {
    if (process.env.NODE_ENV === 'production')
      throw new HttpError(503, 'Location search is not configured. Choose a curated destination.')
    if (Date.now() - lastRequest < 1200)
      throw new HttpError(429, 'Please wait a moment before searching again.')
    lastRequest = Date.now()
  }
  const r = await fetch(`https://nominatim.openstreetmap.org/${path}`, {
    headers: {
      'User-Agent': `Fariela/2.0${process.env.NEXT_PUBLIC_CONTACT_EMAIL ? ` (${process.env.NEXT_PUBLIC_CONTACT_EMAIL})` : ''}`
    },
    signal: AbortSignal.timeout(6500)
  })
  if (!r.ok) throw new HttpError(502, 'Location lookup is unavailable. Please try again.')
  return r.json()
}
export async function reverseGeocode(lat, lng) {
  return lookup(`rev:${lat.toFixed(4)},${lng.toFixed(4)}`, async () => {
    try {
      return classifyLocation(
        await nominatim(
          `reverse?lat=${lat}&lon=${lng}&format=jsonv2&zoom=10&addressdetails=1&accept-language=en`
        ),
        lat,
        lng
      )
    } catch (e) {
      if (e instanceof HttpError && e.status === 429) throw e
      return {
        name: 'Selected area',
        country: '',
        lat,
        lng,
        kind: 'unknown',
        planningEligible: false,
        explanation:
          'We could not identify this location accurately. Search for a city or choose another destination.'
      }
    }
  })
}
export async function searchLocations(query) {
  const local = featuredDestinations
    .filter((d) => `${d.name} ${d.country}`.toLowerCase().includes(query.toLowerCase()))
    .map((d) => ({
      ...d,
      kind: d.slug === 'bali' ? 'region' : 'settlement',
      planningEligible: true,
      source: 'Fariela curated destinations'
    }))
  if (local.length) return local.slice(0, 5)
  return lookup(`search:${query.toLowerCase()}`, async () => {
    const data = await nominatim(
      `search?q=${encodeURIComponent(query)}&format=jsonv2&limit=5&addressdetails=1&accept-language=en`
    )
    return data.map((d) => ({
      ...classifyLocation(d, Number(d.lat), Number(d.lon)),
      name: d.name || d.display_name.split(',')[0]
    }))
  })
}
export async function forwardGeocode(query) {
  return (await searchLocations(query))[0] || null
}
