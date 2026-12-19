import { distanceKm } from './location.mjs'

const regions = new Intl.DisplayNames(['en'], { type: 'region' })
const files = new Map()
function readAtlas(file) {
  if (!files.has(file)) {
    const pending = fetch('/atlas/' + file + '.json', { signal: AbortSignal.timeout(8000) })
      .then((response) => {
        if (!response.ok) throw new Error('Atlas unavailable')
        return response.json()
      })
      .catch(() => {
        files.delete(file)
        return []
      })
    files.set(file, pending)
  }
  return files.get(file)
}

// Rings use alternating longitude and latitude in thousandths of a degree.
function inside(ring, x, y) {
  let hit = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const yi = ring[i + 1],
      yj = ring[j + 1]
    if (yi > y !== yj > y && x < ring[i] + ((ring[j] - ring[i]) * (y - yi)) / (yj - yi)) hit = !hit
  }
  return hit
}
function countryAt(borders, lat, lng) {
  const x = lng * 1000,
    y = lat * 1000
  return borders.find(
    ([, west, south, east, north, rings]) =>
      west <= x &&
      x <= east &&
      south <= y &&
      y <= north &&
      inside(rings[0], x, y) &&
      !rings.slice(1).some((ring) => inside(ring, x, y))
  )?.[0]
}

function city([name, code, lat, lng, timeZone]) {
  return {
    name,
    country: regions.of(code),
    lat,
    lng,
    timeZone,
    kind: 'city',
    planningEligible: true
  }
}

export function locatePin(lat, lng, cities = [], borders = []) {
  const code = countryAt(borders, lat, lng)
  const coordinates = lat.toFixed(4) + ', ' + lng.toFixed(4)
  const nearby = []
  for (const row of cities) {
    if ((code && row[1] !== code) || Math.abs(lat - row[2]) > 4) continue
    const km = distanceKm(lat, lng, row[2], row[3])
    if (km > (code ? 400 : 60) || (nearby.length === 4 && km >= nearby[3].km)) continue
    nearby.push({ ...city(row), km })
    nearby.sort((a, b) => a.km - b.km)
    if (nearby.length > 4) nearby.pop()
  }
  const closest = nearby[0]
  // Keep the pin at the user's coordinates even when suggesting a city as a base.
  if (closest && closest.km <= (code ? 15 : 3)) {
    return { ...closest, lat, lng, coordinates, nearby: nearby.slice(1) }
  }
  const country = code ? regions.of(code) : ''
  return {
    lat,
    lng,
    coordinates,
    country,
    name: country || 'Dropped pin',
    planningEligible: false,
    isRemoteArea: true,
    nearby: nearby.slice(0, 3)
  }
}

export async function lookupPin(lat, lng) {
  const [cities, borders, airports] = await Promise.all([
    readAtlas('cities'),
    readAtlas('borders'),
    readAtlas('airports')
  ])
  const pin = locatePin(lat, lng, cities, borders)
  if (pin.country) {
    pin.airports = airports
      .filter(([, code, y]) => Math.abs(lat - y) < 2 && regions.of(code) === pin.country)
      .map(([name, , y, x, iata]) => ({ name, iata, km: distanceKm(lat, lng, y, x) }))
      .filter((airport) => airport.km <= 160)
      .sort((a, b) => a.km - b.km)
      .slice(0, 2)
  }
  return pin
}

function fold(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/,/g, '').trim()
}

export async function searchAtlas(query) {
  const q = fold(query)
  if (q.length < 2) return []
  const cities = await readAtlas('cities')
  const exact = [],
    partial = []
  for (const row of cities) {
    const name = fold(row[0])
    if (name === q || (q.startsWith(name + ' ') && name + ' ' + fold(regions.of(row[1])) === q)) {
      exact.push(city(row))
      if (exact.length === 5) break
    } else if (partial.length < 5 && name.startsWith(q)) partial.push(city(row))
  }
  return exact.length ? exact : partial
}
