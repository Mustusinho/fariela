import { httpsUrl } from './config.mjs'
export const providers = [
  { id: 'booking', category: 'hotel', label: 'Hotels', env: 'HOTEL' },
  { id: 'google-flights', category: 'flight', label: 'Flights', env: 'FLIGHT' },
  { id: 'getyourguide', category: 'activity', label: 'Activities', env: 'ACTIVITY' },
  { id: 'safetywing', category: 'insurance', label: 'Insurance', env: 'INSURANCE' }
]
export function bookingLinks(destination = {}, env = {}) {
  const search = [destination.name, destination.country].filter(Boolean).join(', ') || 'travel'
  const defaults = {
    hotel: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(search)}`,
    flight: `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights to ${search}`)}`,
    activity: `https://www.getyourguide.com/s/?q=${encodeURIComponent(search)}`,
    insurance: 'https://safetywing.com/nomad-insurance/'
  }
  return providers.map((p) => {
    // Owner supplies a complete approved URL; no guessed partner IDs or parameters.
    const configured = httpsUrl(
      (env[`NEXT_PUBLIC_AFFILIATE_${p.env}_URL`] || '').replaceAll(
        '{destination}',
        encodeURIComponent(search)
      )
    )
    const affiliate = env.NEXT_PUBLIC_AFFILIATES_ENABLED === 'true' && Boolean(configured)
    const url = new URL(affiliate ? configured : defaults[p.category])
    url.searchParams.set('utm_source', 'fariela')
    url.searchParams.set('utm_medium', affiliate ? 'affiliate' : 'referral')
    url.searchParams.set('utm_campaign', 'trip_planning')
    url.searchParams.set('utm_content', p.category)
    return { ...p, provider: url.hostname, url: url.toString(), affiliate }
  })
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const milliseconds = Date.parse(value)
  return (
    Number.isFinite(milliseconds) && new Date(milliseconds).toISOString().slice(0, 10) === value
  )
}

export function datedStayLink(destination, stay, today, env = {}) {
  const { checkIn, checkOut, adults, rooms, childAges } = stay
  const adultCount = Number(adults)
  const roomCount = Number(rooms)
  if (
    !destination?.name?.trim() ||
    !validDate(today) ||
    !validDate(checkIn) ||
    !validDate(checkOut) ||
    checkIn < today ||
    checkOut <= checkIn ||
    !Number.isInteger(adultCount) ||
    adultCount < 1 ||
    adultCount > 30 ||
    !Number.isInteger(roomCount) ||
    roomCount < 1 ||
    roomCount > 30 ||
    !Array.isArray(childAges) ||
    childAges.length > 10 ||
    childAges.some((age) => !/^\d{1,2}$/.test(String(age)) || Number(age) > 17)
  ) {
    return null
  }

  const hotel = bookingLinks(destination, env).find((link) => link.category === 'hotel')
  const url = new URL(hotel.url)
  // Only add booking fields to the provider's own search page.
  // Leave owner-provided partner links intact if their destination differs.
  const expectedSearch = [destination.name, destination.country].filter(Boolean).join(', ')
  if (
    !['booking.com', 'www.booking.com'].includes(url.hostname) ||
    url.pathname !== '/searchresults.html' ||
    url.searchParams.get('ss') !== expectedSearch ||
    url.searchParams.has('dest_id')
  )
    return null

  url.searchParams.set('checkin', checkIn)
  url.searchParams.set('checkout', checkOut)
  url.searchParams.set('group_adults', String(adultCount))
  url.searchParams.set('no_rooms', String(roomCount))
  url.searchParams.set('group_children', String(childAges.length))
  const oldAges = [...url.searchParams.keys()].filter(
    (key) => key === 'age' || /^age\[\d+\]$/.test(key)
  )
  for (const key of oldAges) url.searchParams.delete(key)
  for (const age of childAges) url.searchParams.append('age', String(Number(age)))
  return { ...hotel, url: url.href }
}
