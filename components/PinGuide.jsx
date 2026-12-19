import { useLanguage } from '@/components/layout/LanguageProvider'
import { useState } from 'react'
import { localizedCountry } from '@/lib/language.mjs'

function localTime(zone, locale) {
  if (!zone) return ''
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale, {
      timeZone: zone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date())
  } catch {
    return ''
  }
}

export default function PinGuide({ place, brief, onAsk }) {
  const { locale, t } = useLanguage()
  const [topic, setTopic] = useState('Start here')
  const { name, country, nearby = [], airports = [], timeZone, isRemoteArea, coordinates } = place
  const city = nearby[0]
  const airport = airports[0]
  const clock = localTime(timeZone, locale)
  const base = isRemoteArea ? city?.name || t('a confirmed town') : t(name)
  const distance = (km) =>
    km < 1 ? t('under 1 km') : t('{distance} km', { distance: Math.round(km) })
  const arrival = airport
    ? t(
        'Check connections via {airport} ({code}), {distance} from the pin in a straight line. Confirm passenger service and onward transport before booking.',
        {
          airport: airport.name,
          code: airport.iata,
          distance: distance(airport.km)
        }
      )
    : t(brief.transport_tips?.[0] || 'Confirm a route to your accommodation before departure.')
  const around = nearby
    .slice(0, 3)
    .map((p) => p.name + ' · ' + distance(p.km))
    .join(' / ')
  const answers = {
    'Start here': isRemoteArea
      ? t('No confirmed city at {coordinates}.', { coordinates }) +
        ' ' +
        (city
          ? t(
              'Consider {city} as a base, {distance} away in a straight line. Confirm access to the pin.',
              {
                city: city.name,
                distance: distance(city.km)
              }
            )
          : t('Zoom in or search for a nearby town before planning a route.'))
      : brief.mode === 'checklist'
        ? t('Start in {place}.', { place: [t(name), localizedCountry(country, locale)].filter(Boolean).join(', ') }) +
          ' ' +
          (city
            ? t(
                'Compare a side trip to {city} ({distance} straight-line distance) with a full day in {place}.',
                {
                  city: city.name,
                  distance: distance(city.km),
                  place: name
                }
              )
            : arrival)
        : t(brief.overview),
    'First day':
      isRemoteArea && !city
        ? t('First identify a reachable town. A dropped pin may be offshore or inaccessible.')
        : t('Base yourself in {place}.', { place: base }) +
          ' ' +
          t((brief.mode !== 'checklist' && brief.things_to_do?.[0]) ||
            'Pick one area near your stay for a walk and a meal.') +
          ' ' +
          t('Save the return route offline.'),
    'Getting there': arrival,
    ...(around
      ? {
          Nearby: t('{places}. Straight-line distances from the pin. Check actual travel times.', {
            places: around
          })
        }
      : {}),
    Packing: brief.packing_list?.map((item) => t(item)).join(' · ') || t('Bring your documents and a phone charger.')
  }
  return (
    <section className="p-4 bg-blue-50 text-blue-950" aria-label={t('Place guide')}>
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span>
          {brief.mode === 'checklist'
            ? t('Atlas guide')
            : brief.mode === 'ai'
              ? t('AI insights')
              : t('Trip highlights')}
        </span>
        {clock && (
          <span>
            {t('Local time')} · {clock}
          </span>
        )}
      </div>
      <p aria-live="polite" className="my-3 text-sm leading-relaxed">
        {answers[topic] || answers['Start here']}
      </p>
      <div className="flex flex-wrap gap-2">
        {Object.keys(answers).map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={topic === key}
            onClick={() => setTopic(key)}
            className={
              'rounded-full px-3 py-2 text-xs font-semibold ' +
              (topic === key ? 'bg-blue-700 text-white' : 'bg-white text-blue-800')
            }
          >
            {t(key)}
          </button>
        ))}
      </div>
      {onAsk ? (
        <button onClick={onAsk} className="mt-3 text-sm font-bold text-blue-800">
          {t('Ask AI about this place →')}
        </button>
      ) : (
        <p className="mt-3 text-xs text-gray-600">
          {t('Choose a topic for saved tips. Live AI is off.')}
        </p>
      )}
    </section>
  )
}
